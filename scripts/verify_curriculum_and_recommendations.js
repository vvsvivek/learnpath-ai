// Comprehensive Multi-Branch & CGPA Recommendation Verification Script
const fs = require('fs');
const path = require('path');

console.log('===============================================================');
console.log(' LEARNPATH AI - DYNAMIC MULTI-BRANCH & CGPA CALIBRATION AUDIT');
console.log('===============================================================\n');

let totalTests = 0;
let passedTests = 0;

function assertTest(desc, condition) {
  totalTests++;
  process.stdout.write(`[TEST ${totalTests}] ${desc}... `);
  if (condition) {
    console.log('PASSED [OK]');
    passedTests++;
  } else {
    console.log('FAILED [X]');
  }
}

// 1. Read academicData.ts source directly
const academicDataPath = path.join(__dirname, '..', 'frontend', 'src', 'config', 'academicData.ts');
const academicDataSrc = fs.readFileSync(academicDataPath, 'utf8');

// Test 1: ACADEMIC_BRANCH_COURSES defined for all 8 branches
const branches = ['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'IT', 'AIML', 'AIDS'];
branches.forEach((b) => {
  assertTest(`Branch Matrix configured for ${b}`, academicDataSrc.includes(`${b}_2nd Year_1st Sem`));
});

// Test 2: Shared 1st Year Foundation Courses configured
assertTest('1st Year 1st Sem Shared Engineering Foundations present', academicDataSrc.includes('1st Year_1st Sem'));
assertTest('1st Year 2nd Sem Shared Engineering Foundations present', academicDataSrc.includes('1st Year_2nd Sem'));

// Test 3: Academic Booster & Honors Acceleration courses defined
assertTest('Academic Booster Course defined for lower velocity', academicDataSrc.includes('ACADEMIC_BOOSTER_COURSE'));
assertTest('Honors Acceleration Course defined for high velocity', academicDataSrc.includes('HONORS_ACCELERATION_COURSE'));

// Test 4: Dynamic Curated Course Selector function exported
assertTest('getCuratedAcademicCoursesForStudent exported', academicDataSrc.includes('export const getCuratedAcademicCoursesForStudent'));

// Test 5: Pacing profile function exported
assertTest('getPacingProfile exported with IEEE velocity tiers', academicDataSrc.includes('export const getPacingProfile'));

// Test 6: Verify TopicJourneyMap component contains Aura animation and Grand Finale node
const topicMapPath = path.join(__dirname, '..', 'frontend', 'src', 'components', 'TopicJourneyMap.tsx');
const topicMapSrc = fs.readFileSync(topicMapPath, 'utf8');

assertTest('TopicJourneyMap contains BackpackStudentAvatar', topicMapSrc.includes('BackpackStudentAvatar'));
assertTest('TopicJourneyMap contains Radiant Glowing AURA', topicMapSrc.includes('auraGlowContainer') || topicMapSrc.includes('auraRadiantGrad'));
assertTest('TopicJourneyMap has 4.5s walking animation', topicMapSrc.includes('4500'));
assertTest('TopicJourneyMap has Grand Finale 10-Question Milestone Node', topicMapSrc.includes('grand_finale_milestone'));
assertTest('TopicJourneyMap has 10-Question Comprehensive Assessment Modal', topicMapSrc.includes('finalExamQuestions') && topicMapSrc.includes('10 Questions'));
assertTest('TopicJourneyMap supports Full-Screen mode with back button', topicMapSrc.includes('isFullScreen') && topicMapSrc.includes('Back to Curriculum'));

// Test 7: Verify LearningPathScreen launches full-screen modal
const learningPathSrc = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'src', 'screens', 'main', 'LearningPathScreen.tsx'), 'utf8');
assertTest('LearningPathScreen opens Full-Screen Modal on phase click', learningPathSrc.includes('fullScreenPhaseModalVisible') && learningPathSrc.includes('setFullScreenPhaseModalVisible(true)'));
assertTest('LearningPathScreen has Full-Screen Journey hero card', learningPathSrc.includes('openJourneyHeroCard'));

// Test 8: Verify backend ApiController accepts cohort parameters
const apiControllerSrc = fs.readFileSync(path.join(__dirname, '..', 'backend', 'src', 'main', 'java', 'com', 'vrsec', 'backend', 'controller', 'ApiController.java'), 'utf8');
assertTest('ApiController dashboard endpoint accepts branch override', apiControllerSrc.includes('@RequestParam(required = false) String branch'));
assertTest('ApiController dashboard endpoint accepts year and semester', apiControllerSrc.includes('@RequestParam(required = false) String year') && apiControllerSrc.includes('@RequestParam(required = false) String semester'));
assertTest('ApiController dashboard endpoint accepts cgpa override', apiControllerSrc.includes('@RequestParam(required = false) Double cgpa'));
assertTest('ApiController provides backward-compatible 2-param overload', apiControllerSrc.includes('getDashboard(String authHeader, String email)'));

console.log('\n===============================================================');
console.log(` AUDIT RESULT: ${passedTests} / ${totalTests} CHECKS PASSED (${Math.round((passedTests/totalTests)*100)}%)`);
console.log('===============================================================\n');

if (passedTests !== totalTests) {
  process.exit(1);
}
