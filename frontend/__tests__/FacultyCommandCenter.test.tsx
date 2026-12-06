import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import FacultyHomeScreen from '../src/screens/main/FacultyHomeScreen';
import FacultyDashboardScreen from '../src/screens/main/FacultyDashboardScreen';

// Mock API calls
jest.mock('../src/services/api', () => ({
  api: {
    getFacultyOverview: jest.fn().mockResolvedValue({
      totalEligibleStudents: 120,
      slowLearnersCount: 15,
      fastLearnersCount: 28,
      consistentLearnersCount: 77,
      verifiedDepartment: 'CSE',
    }),
    getFacultyStudents: jest.fn().mockResolvedValue([
      {
        id: 101,
        name: 'V. Rahul Sharma',
        email: '21071a0501@vrsec.ac.in',
        academicYear: '3rd Year',
        semester: '1st Sem',
        cgpa: 5.8,
        progressPercent: 35,
        quizzesTaken: 4,
        averageQuizScore: 48,
        failedQuizzesCount: 3,
        weakConceptsCount: 4,
        learnerCategory: 'SLOW_LEARNER',
      },
      {
        id: 102,
        name: 'P. Ananya Reddy',
        email: '21071a0502@vrsec.ac.in',
        academicYear: '3rd Year',
        semester: '1st Sem',
        cgpa: 9.4,
        progressPercent: 88,
        quizzesTaken: 8,
        averageQuizScore: 94,
        failedQuizzesCount: 0,
        weakConceptsCount: 0,
        learnerCategory: 'FAST_LEARNER',
      },
    ]),
    getConceptHeatmap: jest.fn().mockResolvedValue({
      department: 'CSE',
      units: [
        {
          unitNumber: 1,
          unitTitle: 'Process Management & Kernel Concurrency',
          retentionScore: 62.5,
          difficultyLevel: 'CHALLENGING',
          topics: [
            {
              topicId: 'T101',
              title: 'Semaphore Synchronization',
              retentionPercent: 54,
              difficulty: 'CRITICAL',
              avgQuizScore: 52,
              failedStudentsCount: 38,
            },
          ],
        },
      ],
      tomorrowLectureRecommendation: {
        focusUnit: 'Unit 1: Process Management & Kernel Concurrency',
        focusTopic: 'Semaphore Synchronization & Deadlock Invariants',
        pedagogicalRationale: '38 students scored <= 50% on binary semaphore invariance quizzes.',
      },
    }),
    getEarlyWarningAnalytics: jest.fn().mockResolvedValue({
      department: 'CSE',
      atRiskCount: 12,
      criticalRiskCount: 4,
      students: [
        {
          studentId: 101,
          name: 'V. Rahul Sharma',
          email: '21071a0501@vrsec.ac.in',
          riskScore: 78.4,
          riskLevel: 'CRITICAL',
          cgpa: 5.8,
          failedQuizzesCount: 3,
          progressPercent: 35,
          riskFactors: ['CGPA < 6.5', '3 Failed Quizzes', 'Progress < 50%'],
          recommendedIntervention: 'Push Foundation Booster Pack & Schedule 1-on-1 Review',
        },
      ],
    }),
    getObeAttainment: jest.fn().mockResolvedValue({
      department: 'CSE',
      academicYear: '2025-2026',
      courseCode: 'CS301',
      courseTitle: 'Operating Systems & System Architecture',
      overallAttainmentLevel: 2,
      complianceStatus: 'COMPLIANT_LEVEL_2',
      targetThreshold: 70.0,
      courseOutcomes: [
        {
          coId: 'CO1',
          description: 'Model process scheduling and concurrency controls',
          attainmentPercent: 74.2,
          level: 3,
          mappedPos: ['PO1', 'PO2', 'PO3'],
        },
        {
          coId: 'CO2',
          description: 'Analyze memory hierarchy and paging algorithms',
          attainmentPercent: 65.8,
          level: 2,
          mappedPos: ['PO1', 'PO4'],
        },
      ],
    }),
    getStudentReport: jest.fn().mockResolvedValue({
      profile: {
        username: 'V. Rahul Sharma',
        email: '21071a0501@vrsec.ac.in',
        branch: 'CSE',
        academicYear: '3rd Year',
        semester: '1st Sem',
        cgpa: 5.8,
      },
      overallAssessmentAverage: 48,
      enrolledCourses: [
        { id: 1, title: 'Operating Systems', progress: 35, currentPhase: 2, totalPhases: 6 },
      ],
      quizAttempts: [
        { id: 10, topic: 'Process Synchronization', score: 4, totalQuestions: 10, percentage: 40, passed: false },
      ],
    }),
  },
}));

jest.setTimeout(25000);

describe('Faculty Command Center & Advanced Academic Tools', () => {
  const mockUserData = {
    username: 'prof_k_rao',
    email: 'k.rao@siddhartha.ac.in',
    branch: 'CSE',
    role: 'FACULTY',
  };

  it('renders FacultyHomeScreen with Department Command Center shortcuts for all 5 engines', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <FacultyHomeScreen userData={mockUserData} onNavigateTab={jest.fn()} />
      );
    });

    const str = JSON.stringify(renderer!.toJSON());
    expect(str).toContain('Department Command Center');
    expect(str).toContain('Student Cohort Progress Hub');
    expect(str).toContain('Curriculum Concept Heatmap');
    expect(str).toContain('At-Risk Early Warning System');
    expect(str).toContain('AI Assessment Studio');
    expect(str).toContain('Outcome-Based Education (OBE) Matrix');
    expect(str).toContain('Faculty AI Advisor');
  });

  it('renders FacultyDashboardScreen with 5 segmented command tabs', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <FacultyDashboardScreen userData={mockUserData} initialTab="STUDENTS" />
      );
    });

    const str = JSON.stringify(renderer!.toJSON());
    expect(str).toContain('Student Cohort');
    expect(str).toContain('Concept Heatmap');
    expect(str).toContain('At-Risk EWS');
    expect(str).toContain('AI Quiz Studio');
    expect(str).toContain('NBA/NAAC OBE');
  });

  it('navigates directly to Concept Heatmap when initialTab is HEATMAP', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <FacultyDashboardScreen userData={mockUserData} initialTab="HEATMAP" />
      );
    });

    const str = JSON.stringify(renderer!.toJSON());
    expect(str).toContain('Concept Heatmap');
  });

  it('navigates directly to Early Warning System when initialTab is EARLY_WARNING', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <FacultyDashboardScreen userData={mockUserData} initialTab="EARLY_WARNING" />
      );
    });

    const str = JSON.stringify(renderer!.toJSON());
    expect(str).toContain('At-Risk Early Warning');
  });

  it('navigates directly to OBE Attainment Matrix when initialTab is OBE_MATRIX', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <FacultyDashboardScreen userData={mockUserData} initialTab="OBE_MATRIX" />
      );
    });

    const str = JSON.stringify(renderer!.toJSON());
    expect(str).toContain('NBA / NAAC OBE Matrix');
    expect(str).toContain('ACCREDITATION COMPLIANCE');
  });

  it('keeps student list compact without inline detail clutter and opens Student Details only on button click', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <FacultyDashboardScreen userData={mockUserData} initialTab="STUDENTS" />
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    const initialStr = JSON.stringify(renderer!.toJSON());
    expect(initialStr).toContain('V. Rahul Sharma');
    expect(initialStr).toContain('View Details');
    // Clumsy inline detail bars/scores must NOT be rendered until View Details is clicked
    expect(initialStr).not.toContain('Average Course Progress');
    expect(initialStr).not.toContain('Process Synchronization');

    const root = renderer!.root;
    const buttons = root.findAll((node) => typeof node.props?.onPress === 'function');
    const detailBtn = buttons.find((btn) =>
      btn.findAll((child) => Array.isArray(child.children) && child.children.join('').includes('View Details')).length > 0
    );
    expect(detailBtn).toBeDefined();

    await act(async () => {
      detailBtn!.props.onPress();
      await Promise.resolve();
      await Promise.resolve();
    });

    const { api } = require('../src/services/api');
    expect(api.getStudentReport).toHaveBeenCalledWith(101);
    const modalStr = JSON.stringify(renderer!.toJSON());
    expect(modalStr).toContain('Student Details');
    expect(modalStr).toContain('Operating Systems');
    expect(modalStr).toContain('Process Synchronization');
  });
});
