import {
  calculateDynamicPhaseCount,
  getPacingProfile,
  validateAcademicSubject,
  getDynamicCourseRoadmap,
  SUBJECT_TOPIC_REGISTRY,
} from '../src/config/academicData';

describe('1. Continuous Dynamic CGPA Pacing Model (Zero If-Else Formula)', () => {
  it('assigns accelerated trajectory (3 phases) for elite high CGPA (>= 9.0)', () => {
    expect(calculateDynamicPhaseCount(9.8)).toBe(3);
    expect(calculateDynamicPhaseCount(9.2)).toBe(3);
    const profile = getPacingProfile(9.5);
    expect(profile.phaseCount).toBe(3);
    expect(profile.paceType).toBe('ACCELERATED_HONORS');
    expect(profile.badgeTitle).toContain('Accelerated Honors');
  });

  it('assigns standard fast track (4 phases) for strong CGPA (7.5 to 8.9)', () => {
    expect(calculateDynamicPhaseCount(8.5)).toBe(4);
    expect(calculateDynamicPhaseCount(7.8)).toBe(4);
    const profile = getPacingProfile(8.0);
    expect(profile.phaseCount).toBe(4);
    expect(profile.paceType).toBe('STANDARD_FAST');
  });

  it('assigns reinforced foundation track (5 phases) for moderate CGPA (6.0 to 7.4)', () => {
    expect(calculateDynamicPhaseCount(6.5)).toBe(5);
    expect(calculateDynamicPhaseCount(6.0)).toBe(5);
    const profile = getPacingProfile(6.2);
    expect(profile.phaseCount).toBe(5);
    expect(profile.paceType).toBe('REINFORCED_FOUNDATION');
  });

  it('assigns extended remedial track (5 to 6 phases) for low CGPA (< 6.0)', () => {
    expect(calculateDynamicPhaseCount(5.0)).toBeGreaterThanOrEqual(5);
    expect(calculateDynamicPhaseCount(4.2)).toBeGreaterThanOrEqual(5);
    const profile = getPacingProfile(4.5);
    expect(profile.phaseCount).toBeGreaterThanOrEqual(5);
  });

  it('handles null, undefined, 0, or negative CGPA safely with median default (7.5 -> 4 phases)', () => {
    expect(calculateDynamicPhaseCount(null)).toBe(4);
    expect(calculateDynamicPhaseCount(undefined)).toBe(4);
    expect(calculateDynamicPhaseCount(0)).toBe(4);
    expect(calculateDynamicPhaseCount(-1.5)).toBe(4);
  });
});

describe('2. Academic Course Search Validation & Anti-Garbage Filter', () => {
  it('rejects keyboard smash and random consonant clusters', () => {
    const r1 = validateAcademicSubject('asdfghjkl');
    expect(r1.isValid).toBe(false);
    expect(r1.errorMessage).toContain('random characters');

    const r2 = validateAcademicSubject('fghjkl');
    expect(r2.isValid).toBe(false);

    const r3 = validateAcademicSubject('zxcvbnm');
    expect(r3.isValid).toBe(false);
  });

  it('rejects pure numbers and repeated characters', () => {
    const rNum = validateAcademicSubject('123456');
    expect(rNum.isValid).toBe(false);
    expect(rNum.errorMessage).toContain('numbers');

    const rRep = validateAcademicSubject('zzzz');
    expect(rRep.isValid).toBe(false);
  });

  it('rejects empty or excessively short/long strings', () => {
    expect(validateAcademicSubject('').isValid).toBe(false);
    expect(validateAcademicSubject('a').isValid).toBe(false);
    expect(validateAcademicSubject('a'.repeat(80)).isValid).toBe(false);
  });

  it('correctly recognizes and normalizes common academic acronyms', () => {
    const os = validateAcademicSubject('os');
    expect(os.isValid).toBe(true);
    expect(os.normalizedTitle).toBe('Operating Systems & Kernel Process Modeling');

    const dbms = validateAcademicSubject('dbms');
    expect(dbms.isValid).toBe(true);
    expect(dbms.normalizedTitle).toBe('Database Management Systems & SQL Mastery');

    const dsa = validateAcademicSubject('dsa');
    expect(dsa.isValid).toBe(true);
    expect(dsa.normalizedTitle).toBe('Data Structures & Algorithmic Complexity');

    const aiml = validateAcademicSubject('aiml');
    expect(aiml.isValid).toBe(true);
    expect(aiml.normalizedTitle).toBe('Artificial Intelligence & Machine Learning');

    const cloud = validateAcademicSubject('cloud');
    expect(cloud.isValid).toBe(true);
    expect(cloud.normalizedTitle).toBe('Cloud Computing & Distributed Systems');
  });

  it('accepts legitimate engineering terms in natural phrasing', () => {
    const r1 = validateAcademicSubject('Operating Systems');
    expect(r1.isValid).toBe(true);

    const r2 = validateAcademicSubject('Computer Networks');
    expect(r2.isValid).toBe(true);

    const r3 = validateAcademicSubject('Digital Logic');
    expect(r3.isValid).toBe(true);
  });
});

describe('3. Dynamic Course Route Generation with Topics, Overviews & Quizzes', () => {
  it('generates a 3-phase accelerated route for high CGPA (9.5)', () => {
    const roadmap = getDynamicCourseRoadmap('Operating Systems', 9.5);
    expect(roadmap.courseTitle).toBe('Operating Systems & Kernel Process Modeling');
    expect(roadmap.phases.length).toBe(3);
    expect(roadmap.pacing.paceType).toBe('ACCELERATED_HONORS');

    // Verify first phase contains topics with overview, resources, and quiz
    const phase1 = roadmap.phases[0];
    expect(phase1.topics.length).toBeGreaterThanOrEqual(1);
    const topic1 = phase1.topics[0];
    expect(topic1.title).toContain('Process');
    expect(topic1.overview.length).toBeGreaterThan(100);
    expect(topic1.resources.length).toBeGreaterThanOrEqual(1);
    expect(topic1.quiz.questions.length).toBe(3);
    expect(topic1.quiz.questions[0].options.length).toBe(4);
    expect(topic1.quiz.questions[0].explanation.length).toBeGreaterThan(10);
  });

  it('generates a 5-phase reinforced route for lower CGPA (6.2)', () => {
    const roadmap = getDynamicCourseRoadmap('Database Management Systems', 6.2);
    expect(roadmap.courseTitle).toBe('Database Management Systems & SQL Mastery');
    expect(roadmap.phases.length).toBe(5);
    expect(roadmap.pacing.paceType).toBe('REINFORCED_FOUNDATION');
  });

  it('ensures every registered subject in SUBJECT_TOPIC_REGISTRY has deep unique content', () => {
    const subjects = Object.keys(SUBJECT_TOPIC_REGISTRY);
    expect(subjects.length).toBeGreaterThanOrEqual(5);

    for (const sub of subjects) {
      const topics = SUBJECT_TOPIC_REGISTRY[sub];
      expect(topics.length).toBeGreaterThanOrEqual(2);
      for (const t of topics) {
        expect(t.overview).toBeTruthy();
        expect(t.quiz.questions.length).toBe(3);
        expect(t.resources.length).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('generates multi-branch curricula across CSE, ECE, EEE, MECH, and CIVIL with ZERO shared matter', () => {
    // 1. CSE
    const cseRoadmap = getDynamicCourseRoadmap('Operating Systems', 8.5, 'CSE');
    // 2. ECE
    const eceRoadmap = getDynamicCourseRoadmap('Digital Logic Design & Verilog Modeling', 8.5, 'ECE');
    // 3. EEE
    const eeeRoadmap = getDynamicCourseRoadmap('Power Electronics & Solid-State Switching', 8.5, 'EEE');
    // 4. MECH
    const mechRoadmap = getDynamicCourseRoadmap('Thermodynamics & Heat Transfer Fundamentals', 8.5, 'MECH');
    // 5. CIVIL
    const civilRoadmap = getDynamicCourseRoadmap('Structural Analysis & Concrete Mechanics', 8.5, 'CIVIL');

    // Verify all 5 branches generate appropriate phase routes
    expect(cseRoadmap.courseTitle).toContain('Operating Systems');
    expect(eceRoadmap.courseTitle).toContain('Digital Logic');
    expect(eeeRoadmap.courseTitle).toContain('Power Electronics');
    expect(mechRoadmap.courseTitle).toContain('Thermodynamics');
    expect(civilRoadmap.courseTitle).toContain('Structural Analysis');

    // Extract first topic titles
    const cseT1 = cseRoadmap.phases[0].topics[0].title;
    const eceT1 = eceRoadmap.phases[0].topics[0].title;
    const eeeT1 = eeeRoadmap.phases[0].topics[0].title;
    const mechT1 = mechRoadmap.phases[0].topics[0].title;
    const civilT1 = civilRoadmap.phases[0].topics[0].title;

    // Strict uniqueness check: No two subjects may share common topic titles
    const allT1 = [cseT1, eceT1, eeeT1, mechT1, civilT1];
    const uniqueT1 = new Set(allT1);
    expect(uniqueT1.size).toBe(5);

    // ECE must contain digital/logic matter, not OS
    expect(eceT1).toContain('Karnaugh');
    // EEE must contain power switches/MOSFETs, not OS
    expect(eeeT1).toContain('Semiconductor');
    // MECH must contain thermodynamics/laws, not OS
    expect(mechT1).toContain('Thermodynamics');
    // CIVIL must contain beams/trusses/structural, not OS
    expect(civilT1).toContain('Structural');
  });

  it('dynamically synthesizes specialized electives for any branch without falling back to common matter', () => {
    // Request a specialized civil engineering course not pre-coded in registry
    const highway = getDynamicCourseRoadmap('Transportation & Highway Engineering', 9.2, 'CIVIL');
    expect(highway.courseTitle).toBe('Transportation & Highway Engineering');
    expect(highway.phases.length).toBe(3); // High CGPA 9.2 -> 3 phases

    const hTopic1 = highway.phases[0].topics[0];
    expect(hTopic1.title).toContain('Transportation & Highway Engineering');
    expect(hTopic1.overview).toContain('CIVIL');
    expect(hTopic1.quiz.questions.length).toBe(3);

    // Request an ECE embedded course
    const iot = getDynamicCourseRoadmap('Internet of Things & Connected Edge Sensors', 7.5, 'ECE');
    expect(iot.phases.length).toBe(4);
    const iotTopic1 = iot.phases[0].topics[0];
    expect(iotTopic1.title).toContain('Internet of Things');
    expect(iotTopic1.overview).toContain('ECE');
  });

  it('provides branch-aware suggestions when invalid course text is detected', () => {
    const eceVal = validateAcademicSubject('asdfghjkl', 'ECE');
    expect(eceVal.isValid).toBe(false);
    expect(eceVal.suggestedCourses?.[0]).toContain('Digital Logic');

    const mechVal = validateAcademicSubject('asdfghjkl', 'MECH');
    expect(mechVal.isValid).toBe(false);
    expect(mechVal.suggestedCourses?.[0]).toContain('Thermodynamics');

    const civilVal = validateAcademicSubject('asdfghjkl', 'CIVIL');
    expect(civilVal.isValid).toBe(false);
    expect(civilVal.suggestedCourses?.[0]).toContain('Structural');
  });
});
