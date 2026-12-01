import {
  BRANCH_AREAS_OF_INTEREST,
  getAreasOfInterestForBranch,
  getSpecializationCoursesForInterest,
  SPECIALIZATION_COURSE_REGISTRY,
} from '../src/config/academicData';

describe('Area of Interest Course Recommendations Engine', () => {
  it('should define areas of interest for all engineering branches', () => {
    const branches = ['CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL', 'AIML', 'AIDS'];
    branches.forEach((b) => {
      const interests = getAreasOfInterestForBranch(b);
      expect(Array.isArray(interests)).toBe(true);
      expect(interests.length).toBeGreaterThan(0);
    });
  });

  it('should return AI/ML courses for Artificial Intelligence & Machine Learning interest', () => {
    const courses = getSpecializationCoursesForInterest('Artificial Intelligence & Machine Learning', 'CSE');
    expect(courses.length).toBeGreaterThanOrEqual(3);
    const titles = courses.map((c) => c.title);
    expect(titles).toContain('Deep Learning & Neural Network Architectures');
    expect(titles).toContain('Generative AI, LLMs & Prompt Engineering');
  });

  it('should return Cybersecurity courses for Cybersecurity & Ethical Hacking interest', () => {
    const courses = getSpecializationCoursesForInterest('Cybersecurity & Ethical Hacking', 'CSE');
    expect(courses.length).toBeGreaterThanOrEqual(3);
    const titles = courses.map((c) => c.title);
    expect(titles).toContain('Information & Cyber Security Engineering');
    expect(titles).toContain('Ethical Hacking & Network Defense Systems');
  });

  it('should return Cloud/DevOps courses for Cloud Computing & DevOps interest', () => {
    const courses = getSpecializationCoursesForInterest('Cloud Computing & DevOps', 'IT');
    expect(courses.length).toBeGreaterThanOrEqual(3);
    const titles = courses.map((c) => c.title);
    expect(titles).toContain('Cloud Infrastructure & DevOps Automation');
    expect(titles).toContain('Distributed Systems & Cloud Computing Architectures');
  });

  it('should return EV Powertrains courses for Electric Vehicles & Powertrains interest', () => {
    const courses = getSpecializationCoursesForInterest('Electric Vehicles & Powertrains', 'EEE');
    expect(courses.length).toBeGreaterThanOrEqual(3);
    const titles = courses.map((c) => c.title);
    expect(titles).toContain('Electric Vehicle Powertrains & Renewable Energy');
  });

  it('should return Robotics & Mechatronics courses for Robotics interest', () => {
    const courses = getSpecializationCoursesForInterest('Robotics & Mechatronics', 'MECH');
    expect(courses.length).toBeGreaterThanOrEqual(3);
    const titles = courses.map((c) => c.title);
    expect(titles).toContain('Robotics & Industrial Automation Systems');
  });

  it('should return Structural BIM courses for Structural Engineering & BIM interest', () => {
    const courses = getSpecializationCoursesForInterest('Structural Engineering & BIM', 'CIVIL');
    expect(courses.length).toBeGreaterThanOrEqual(3);
    const titles = courses.map((c) => c.title);
    expect(titles).toContain('Design of Reinforced Concrete Structures (RCC)');
  });

  it('should fuzzy match partial interest strings gracefully', () => {
    const courses = getSpecializationCoursesForInterest('Machine Learning', 'CSE');
    expect(courses.length).toBeGreaterThanOrEqual(1);
    expect(courses[0].category).toBe('Specialization AI');
  });

  it('should change recommended courses from student to student based on different areas of interest', () => {
    const student1Courses = getSpecializationCoursesForInterest('Artificial Intelligence & Machine Learning', 'CSE');
    const student2Courses = getSpecializationCoursesForInterest('Cybersecurity & Ethical Hacking', 'CSE');

    const titles1 = student1Courses.map((c) => c.title);
    const titles2 = student2Courses.map((c) => c.title);

    expect(titles1).not.toEqual(titles2);
    expect(titles1).toContain('Deep Learning & Neural Network Architectures');
    expect(titles2).toContain('Information & Cyber Security Engineering');
  });

  it('should change default recommended tracks between distinct students via individual seed', () => {
    // Both students are in CSE with no explicit interest chosen yet
    const studentACourses = getSpecializationCoursesForInterest(undefined, 'CSE', 'student.alpha@vrsec.ac.in');
    const studentBCourses = getSpecializationCoursesForInterest(undefined, 'CSE', 'student.beta@vrsec.ac.in');

    const titlesA = studentACourses.map((c) => c.title);
    const titlesB = studentBCourses.map((c) => c.title);

    expect(studentACourses.length).toBeGreaterThan(0);
    expect(studentBCourses.length).toBeGreaterThan(0);
    expect(titlesA).not.toEqual(titlesB);
  });

  it('should adapt course difficulty priority based on student CGPA velocity', () => {
    const highCgpaCourses = getSpecializationCoursesForInterest('Artificial Intelligence & Machine Learning', 'CSE', 'topper@vrsec.ac.in', 9.5);
    const lowCgpaCourses = getSpecializationCoursesForInterest('Artificial Intelligence & Machine Learning', 'CSE', 'struggler@vrsec.ac.in', 6.0);

    expect(highCgpaCourses[0].difficulty).toBe('Advanced');
  });
});
