import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import LearningPathScreen from '../src/screens/main/LearningPathScreen';
import { api } from '../src/services/api';

jest.setTimeout(25000);

const getNodeText = (node: any): string => {
  if (!node) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getNodeText).join('');
  const children = node.children ?? node.props?.children;
  if (children) return getNodeText(children);
  return '';
};

jest.mock('../src/services/api', () => ({
  api: {
    getDashboard: jest.fn().mockResolvedValue({
      profile: {
        name: 'Alex Johnson',
        branch: 'CSE',
        academicYear: '2nd Year',
        semester: '1st Sem',
        cgpa: 8.75,
      },
      activeCourses: [
        {
          id: 101,
          title: 'Operating Systems',
          progress: 33,
          currentPhase: 2,
          totalPhases: 3,
          phases: [
            {
              id: 1,
              phaseNumber: 1,
              title: 'Process Management & Scheduling',
              duration: '2 Hours',
              objectives: 'Understand process states, PCB, and CPU scheduling.',
              studyMaterial: 'Processes transition between New, Ready, Running, Waiting, and Terminated states.',
              isUnlocked: true,
              isCompleted: true,
            },
            {
              id: 2,
              phaseNumber: 2,
              title: 'Synchronization & Deadlocks',
              duration: '3 Hours',
              objectives: 'Apply mutexes, semaphores, and Banker algorithm safely.',
              studyMaterial: 'Critical sections require mutual exclusion, progress, and bounded waiting.',
              isUnlocked: true,
              isCompleted: false,
            },
            {
              id: 3,
              phaseNumber: 3,
              title: 'Virtual Memory & Paging',
              duration: '3 Hours',
              objectives: 'Analyze page replacement algorithms.',
              studyMaterial: 'Paging eliminates external fragmentation.',
              isUnlocked: false,
              isCompleted: false,
            },
          ],
        },
      ],
    }),
    getCatalogue: jest.fn().mockResolvedValue([]),
    getCourseRequests: jest.fn().mockResolvedValue([]),
    generateQuiz: jest.fn().mockResolvedValue({
      questions: [
        {
          id: 1,
          questionText: 'Which condition is NOT required for deadlock?',
          optionA: 'Mutual exclusion',
          optionB: 'Preemption',
          optionC: 'Hold and wait',
          optionD: 'Circular wait',
        },
      ],
    }),
  },
}));

describe('LearningPathScreen - Restored Inline Phase Study Material & Quiz Flow', () => {
  const userData = {
    email: 'student@vrsec.ac.in',
    branch: 'CSE',
    academicYear: '2nd Year',
    semester: '1st Sem',
    cgpa: 8.75,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders inline Phase Study Card and Quiz button without walking avatar journey UI', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <LearningPathScreen
          userData={userData}
          activeSubject="Operating Systems"
          onSelectSubject={jest.fn()}
        />
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    const treeText = getNodeText(renderer!.toJSON());
    expect(treeText).toContain('Syllabus Phases (3)');
    expect(treeText).toContain('Process Management & Scheduling');
    expect(treeText).toContain('Learning Objectives');
    expect(treeText).toContain('Study Material');
    expect(treeText).toContain('Understand process states, PCB, and CPU scheduling.');
    expect(treeText).toContain('Take Phase 1 Quiz (10 Questions)');

    // Walking animation / Full-Screen Journey UI must not be rendered
    expect(treeText).not.toContain('Open Full-Screen Journey');
    expect(treeText).not.toContain('Walk to Next Topic');
    expect(treeText).not.toContain('Walking with Aura');
  });

  it('switches active study card inline on phase tap and launches phase quiz', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <LearningPathScreen
          userData={userData}
          activeSubject="Operating Systems"
          onSelectSubject={jest.fn()}
        />
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    const root = renderer!.root;
    const phase2Btn = root.findAll((node) =>
      typeof node.props?.onPress === 'function' &&
      getNodeText(node).includes('Synchronization & Deadlocks')
    )[0];
    expect(phase2Btn).toBeDefined();

    await act(async () => {
      phase2Btn.props.onPress();
    });

    const updatedText = getNodeText(renderer!.toJSON());
    expect(updatedText).toContain('Apply mutexes, semaphores, and Banker algorithm safely.');
    expect(updatedText).toContain('Take Phase 2 Quiz (10 Questions)');

    const takeQuizBtn = root.findAll((node) =>
      typeof node.props?.onPress === 'function' &&
      getNodeText(node).includes('Take Phase 2 Quiz (10 Questions)')
    )[0];
    expect(takeQuizBtn).toBeDefined();

    await act(async () => {
      takeQuizBtn.props.onPress();
      await Promise.resolve();
    });

    expect(api.generateQuiz).toHaveBeenCalledWith(101, 'Operating Systems', 2);
  });
});
