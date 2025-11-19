import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  onSnapshot,
  updateDoc,
  arrayUnion,
  increment,
} from 'firebase/firestore';
import { db } from './firebase';
import { Decision, DecisionOption, Vote } from '../types';

export const createDecision = async (
  userId: string,
  userName: string,
  title: string,
  description: string,
  options: Omit<DecisionOption, 'id' | 'votes' | 'voters'>[],
  deadlineHours: number = 1
): Promise<Decision> => {
  const decisionRef = doc(collection(db, 'decisions'));
  const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();

  const decision: Decision = {
    id: decisionRef.id,
    title,
    description,
    createdBy: userId,
    createdByName: userName,
    options: options.map((opt, index) => ({
      ...opt,
      id: `option_${index}`,
      votes: 0,
      voters: [],
    })),
    participants: [userId],
    inviteLink: inviteCode,
    deadline: new Date(Date.now() + deadlineHours * 60 * 60 * 1000),
    status: 'active',
    createdAt: new Date(),
  };

  await setDoc(decisionRef, decision);
  return decision;
};

export const getDecision = async (decisionId: string): Promise<Decision | null> => {
  const decisionDoc = await getDoc(doc(db, 'decisions', decisionId));
  if (decisionDoc.exists()) {
    return decisionDoc.data() as Decision;
  }
  return null;
};

export const joinDecisionByCode = async (
  inviteCode: string,
  userId: string
): Promise<Decision | null> => {
  const q = query(
    collection(db, 'decisions'),
    where('inviteLink', '==', inviteCode)
  );
  const querySnapshot = await getDocs(q);

  if (!querySnapshot.empty) {
    const decisionDoc = querySnapshot.docs[0];
    const decision = decisionDoc.data() as Decision;

    // Add user to participants if not already there
    if (!decision.participants.includes(userId)) {
      await updateDoc(doc(db, 'decisions', decision.id), {
        participants: arrayUnion(userId),
      });
    }

    return { ...decision, id: decisionDoc.id };
  }

  return null;
};

export const getUserDecisions = async (userId: string): Promise<Decision[]> => {
  const q = query(
    collection(db, 'decisions'),
    where('participants', 'array-contains', userId)
  );
  const querySnapshot = await getDocs(q);

  return querySnapshot.docs.map((doc) => ({
    ...doc.data(),
    id: doc.id,
  })) as Decision[];
};

export const submitVote = async (
  decisionId: string,
  userId: string,
  optionId: string,
  rating: number
): Promise<void> => {
  const decisionRef = doc(db, 'decisions', decisionId);
  const decision = await getDoc(decisionRef);

  if (!decision.exists()) {
    throw new Error('Decision not found');
  }

  const decisionData = decision.data() as Decision;
  const updatedOptions = decisionData.options.map((opt) => {
    if (opt.id === optionId) {
      // Check if user already voted
      if (!opt.voters.includes(userId)) {
        return {
          ...opt,
          votes: opt.votes + rating,
          voters: [...opt.voters, userId],
        };
      }
    }
    return opt;
  });

  await updateDoc(decisionRef, {
    options: updatedOptions,
  });
};

export const subscribeToDecision = (
  decisionId: string,
  callback: (decision: Decision) => void
) => {
  return onSnapshot(doc(db, 'decisions', decisionId), (doc) => {
    if (doc.exists()) {
      callback({ ...doc.data(), id: doc.id } as Decision);
    }
  });
};

export const finalizeDecision = async (decisionId: string): Promise<void> => {
  const decision = await getDecision(decisionId);
  if (!decision) return;

  // Simple AI: Choose option with highest votes
  const winningOption = decision.options.reduce((prev, current) =>
    prev.votes > current.votes ? prev : current
  );

  await updateDoc(doc(db, 'decisions', decisionId), {
    status: 'completed',
    aiDecision: winningOption.id,
    aiReasoning: `Based on ${decision.participants.length} participants' votes, "${winningOption.title}" received the highest score with ${winningOption.votes} points.`,
    completedAt: new Date(),
  });
};
