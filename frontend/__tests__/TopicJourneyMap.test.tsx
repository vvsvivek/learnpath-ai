import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import TopicJourneyMap from '../src/components/TopicJourneyMap';
import { CourseTopic } from '../src/config/academicData';

const mockTopics: CourseTopic[] = [
  {
    id: 'test_t1',
    topicNumber: 1,
    title: 'Process Concept & States',
    shortSummary: 'Understand processes and state transitions.',
    overview: 'A process is a program in execution with text, data, stack, and PCB.',
    estimatedMinutes: 20,
    resources: [
      {
        title: 'PCB in C',
        type: 'CODE',
        summary: 'Linux struct task_struct overview',
        codeSnippet: 'struct task_struct { pid_t pid; };',
      },
    ],
    quiz: {
      id: 'quiz_t1',
      topicTitle: 'Process Concept',
      questions: [
        {
          id: 1,
          question: 'What is NOT in the PCB?',
          options: ['Program Counter', 'CPU Registers', 'Raw source code file', 'PID'],
          correctOption: 2,
          explanation: 'Source code is not stored in the PCB.',
          conceptTag: 'Process Management',
        },
        {
          id: 2,
          question: 'Running to Waiting transition occurs on?',
          options: ['Timer interrupt', 'I/O request', 'Exit system call', 'Fork call'],
          correctOption: 1,
          explanation: 'I/O request causes process to wait.',
          conceptTag: 'State Transitions',
        },
        {
          id: 3,
          question: 'Primary role of Dispatcher?',
          options: ['Compilation', 'Giving CPU to chosen process', 'Paging', 'Linking'],
          correctOption: 1,
          explanation: 'Dispatcher switches context.',
          conceptTag: 'CPU Scheduling',
        },
      ],
    },
    isLocked: false,
    isCompleted: false,
  },
  {
    id: 'test_t2',
    topicNumber: 2,
    title: 'CPU Scheduling Algorithms',
    shortSummary: 'Analyze FCFS, SJF and Round Robin.',
    overview: 'Scheduling allocates CPU to ready processes.',
    estimatedMinutes: 25,
    resources: [],
    quiz: {
      id: 'quiz_t2',
      topicTitle: 'CPU Scheduling',
      questions: [
        {
          id: 1,
          question: 'Optimal algorithm for minimum average waiting time?',
          options: ['FCFS', 'SJF', 'RR', 'Priority'],
          correctOption: 1,
          explanation: 'SJF is optimal.',
          conceptTag: 'Scheduling',
        },
      ],
    },
    isLocked: true,
    isCompleted: false,
  },
];

describe('TopicJourneyMap - Byju\'s/Duolingo Style Visual Route & Walking Backpack Student', () => {
  it('renders phase header with continuous pacing badge and progress indicators', () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <TopicJourneyMap
          courseTitle="Operating Systems & Kernel Process Modeling"
          phaseNumber={1}
          phaseTitle="Foundational Concepts & Principles"
          topics={mockTopics}
          cgpa={9.2}
        />
      );
    });

    const str = JSON.stringify(renderer!.toJSON());
    expect(str).toContain('PHASE');
    expect(str).toContain('Foundational Concepts & Principles');
    expect(str).toContain('Operating Systems & Kernel Process Modeling');
    expect(str).toContain('Interactive Learning Route');
    expect(str).toContain('Phase Route Mastery');
  });

  it('renders interactive topic nodes with badges and lock states', () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <TopicJourneyMap
          courseTitle="Operating Systems"
          phaseNumber={1}
          phaseTitle="Phase 1"
          topics={mockTopics}
          cgpa={8.0}
        />
      );
    });

    const str = JSON.stringify(renderer!.toJSON());
    expect(str).toContain('Process Concept & States');
    expect(str).toContain('CPU Scheduling Algorithms');
    expect(str).toContain('Tap to Learn');
    expect(str).toContain('Complete prior topic');
    expect(str).toContain('You are here');
  });

  it('renders the animated student avatar carrying a backpack on the trail', () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <TopicJourneyMap
          courseTitle="Operating Systems"
          phaseNumber={1}
          phaseTitle="Phase 1"
          topics={mockTopics}
          cgpa={8.5}
        />
      );
    });

    const str = JSON.stringify(renderer!.toJSON());
    expect(str).toContain('You are here');
    expect(str).toContain('Walk to Next Topic (4.5s Stride with Aura)');
  });

  it('renders the Grand Finale milestone node 🏆 for Phase Comprehensive Assessment directly on the map', () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <TopicJourneyMap
          courseTitle="Operating Systems"
          phaseNumber={1}
          phaseTitle="Phase 1"
          topics={mockTopics}
          cgpa={8.5}
        />
      );
    });

    const str = JSON.stringify(renderer!.toJSON());
    expect(str).toContain('GRAND FINALE');
    expect(str).toContain('Phase 1 Comprehensive Exam');
    expect(str).toContain('10 Questions');
  });

  it('renders in full-screen mode with back button and sticky curriculum headers', () => {
    const handleClose = jest.fn();
    let renderer: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <TopicJourneyMap
          courseTitle="Operating Systems"
          phaseNumber={1}
          phaseTitle="Phase 1"
          topics={mockTopics}
          cgpa={8.5}
          isFullScreen={true}
          onCloseFullScreen={handleClose}
        />
      );
    });

    const str = JSON.stringify(renderer!.toJSON());
    expect(str).toContain('Back to Curriculum');
    expect(str).toContain('FULL-SCREEN JOURNEY');
  });
});
