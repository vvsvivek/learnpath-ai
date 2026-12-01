import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Modal,
  Animated,
  Dimensions,
  Easing,
  Alert,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import Svg, {
  Path,
  Circle,
  G,
  Rect,
  Defs,
  LinearGradient,
  Stop,
  Ellipse,
} from 'react-native-svg';
import { Colors, Shadows, Radii, Spacing } from '../styles/theme';
import {
  CourseTopic,
  CourseTopicResource,
  TopicQuizQuestion,
  getPacingProfile,
} from '../config/academicData';

const { width } = Dimensions.get('window');
const MAP_WIDTH = width - 32;
const NODE_HEIGHT = 140;

interface TopicJourneyMapProps {
  courseId?: number;
  courseTitle: string;
  phaseNumber: number;
  phaseTitle: string;
  topics: CourseTopic[];
  cgpa?: number;
  email?: string;
  isPhaseCompleted?: boolean;
  onTopicComplete?: (topicId: string, nextTopicId?: string) => void;
  onPhaseComplete?: (phaseNumber: number) => void;
  isFullScreen?: boolean;
  onCloseFullScreen?: () => void;
}

/**
 * 10-Question Phase Comprehensive Final Exam Question
 */
interface PhaseFinalQuestion {
  id: number;
  question: string;
  options: string[];
  correctOption: number;
  explanation: string;
  conceptTag: string;
}

/**
 * Realistic 3D Human Student Avatar with Radiant Glowing AURA:
 * Authentic engineering student with styled hair, friendly expression,
 * royal blue sweatshirt, warm leather tan backpack, dark denim, and natural walking stride.
 * When walking, a radiant glowing AURA (electric sky blue, indigo, and gold energy halo with ground ripple shockwaves)
 * pulses visibly around the student and backpack.
 */
const BackpackStudentAvatar = ({
  isWalking,
  auraPulse,
  isTrophyStage,
}: {
  isWalking: boolean;
  auraPulse: Animated.Value;
  isTrophyStage?: boolean;
}) => {
  return (
    <View style={styles.avatarWrapper}>
      {/* 1. RADIANT GLOWING AURA (Pulsing Energy Field & Ground Ripples) */}
      {(isWalking || isTrophyStage) && (
        <Animated.View
          style={[
            styles.auraGlowContainer,
            {
              transform: [
                {
                  scale: auraPulse.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [1.0, 1.35, 1.0],
                  }),
                },
              ],
              opacity: auraPulse.interpolate({
                inputRange: [0, 0.5, 1],
                outputRange: [0.95, 0.45, 0.95],
              }),
            },
          ]}
        >
          <Svg width={96} height={120} viewBox="0 0 96 120">
            <Defs>
              <LinearGradient id="auraRadiantGrad" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor="#38BDF8" stopOpacity={0.85} />
                <Stop offset="50%" stopColor="#60A5FA" stopOpacity={0.65} />
                <Stop offset="80%" stopColor="#818CF8" stopOpacity={0.4} />
                <Stop offset="100%" stopColor="#F59E0B" stopOpacity={0.2} />
              </LinearGradient>
              <LinearGradient id="groundRippleGrad" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0%" stopColor="#38BDF8" stopOpacity={0.7} />
                <Stop offset="50%" stopColor="#F59E0B" stopOpacity={0.8} />
                <Stop offset="100%" stopColor="#60A5FA" stopOpacity={0.7} />
              </LinearGradient>
            </Defs>

            {/* Expanding Ground Shockwave Ripples */}
            <Ellipse
              cx="48"
              cy="104"
              rx="42"
              ry="9"
              fill="none"
              stroke="url(#groundRippleGrad)"
              strokeWidth={2.5}
              strokeDasharray="4, 3"
            />
            <Ellipse
              cx="48"
              cy="104"
              rx="28"
              ry="6"
              fill="#38BDF8"
              fillOpacity={0.25}
            />

            {/* Outer Luminous Glowing Energy Aura Halo */}
            <Ellipse
              cx="48"
              cy="55"
              rx="38"
              ry="48"
              fill="url(#auraRadiantGrad)"
              stroke="#38BDF8"
              strokeWidth={1.5}
              strokeOpacity={0.6}
            />

            {/* Radiant Kinetic Star Flares */}
            <Circle cx="16" cy="36" r="3" fill="#67E8F9" />
            <Circle cx="80" cy="42" r="3.5" fill="#FDE047" />
            <Circle cx="18" cy="74" r="2.5" fill="#38BDF8" />
            <Circle cx="78" cy="78" r="2.5" fill="#818CF8" />
          </Svg>
        </Animated.View>
      )}

      {/* Subtle Resting Position Ambient Glow */}
      {!isWalking && !isTrophyStage && (
        <View style={styles.restingAuraGlow}>
          <Svg width={74} height={98} viewBox="0 0 74 98">
            <Ellipse cx="37" cy="94" rx="24" ry="4" fill="#38BDF8" fillOpacity={0.18} />
            <Ellipse
              cx="37"
              cy="46"
              rx="28"
              ry="38"
              fill="none"
              stroke="#60A5FA"
              strokeWidth={1.2}
              strokeOpacity={0.3}
              strokeDasharray="3, 3"
            />
          </Svg>
        </View>
      )}

      {/* 2. REALISTIC 3D STUDENT WITH BACKPACK */}
      <Svg width={60} height={88} viewBox="0 0 60 88" fill="none">
        <Defs>
          {/* Sweatshirt Royal Blue Gradient */}
          <LinearGradient id="hoodieGrad" x1="0" y1="0" x2="30" y2="40" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#3B82F6" />
            <Stop offset="50%" stopColor="#2563EB" />
            <Stop offset="100%" stopColor="#1D4ED8" />
          </LinearGradient>
          {/* Leather Tan Backpack Gradient */}
          <LinearGradient id="backpackGrad" x1="0" y1="0" x2="18" y2="30" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#F59E0B" />
            <Stop offset="60%" stopColor="#D97706" />
            <Stop offset="100%" stopColor="#92400E" />
          </LinearGradient>
          {/* Warm Human Skin Gradient */}
          <LinearGradient id="skinGrad" x1="0" y1="0" x2="16" y2="18" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#FED7AA" />
            <Stop offset="100%" stopColor="#FDBA74" />
          </LinearGradient>
          {/* Hair Chestnut Brown Gradient */}
          <LinearGradient id="hairGrad" x1="0" y1="0" x2="28" y2="20" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#92400E" />
            <Stop offset="50%" stopColor="#78350F" />
            <Stop offset="100%" stopColor="#451A03" />
          </LinearGradient>
          {/* Denim Pants Gradient */}
          <LinearGradient id="denimGrad" x1="0" y1="0" x2="20" y2="35" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#334155" />
            <Stop offset="100%" stopColor="#0F172A" />
          </LinearGradient>
        </Defs>

        {/* Ground Drop Shadow */}
        <Ellipse cx="30" cy="84" rx="18" ry="4" fill="#000000" fillOpacity={0.14} />

        {/* 3D Tan Leather Backpack (on student's back) */}
        <Rect x="6" y="24" width="14" height="26" rx="5" fill="url(#backpackGrad)" stroke="#78350F" strokeWidth="1.2" />
        {/* Backpack Zipper & Accent Pocket */}
        <Rect x="8" y="32" width="10" height="12" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="0.8" />
        <Path d="M10 37 L16 37" stroke="#FDE68A" strokeWidth="1.2" strokeLinecap="round" />
        {/* Padded Shoulder Straps */}
        <Path d="M16 25 C16 18 24 18 24 26 L24 40" stroke="#B45309" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        <Path d="M18 26 C18 20 25 20 25 27 L25 40" stroke="#F59E0B" strokeWidth="1.2" strokeLinecap="round" fill="none" />

        {/* College Sweatshirt Torso */}
        <Path d="M20 22 C20 19 40 19 42 22 L40 50 C40 52 20 52 20 50 Z" fill="url(#hoodieGrad)" />
        {/* White Inner Shirt Collar Accent */}
        <Path d="M27 22 L31 27 L35 22 Z" fill="#FFFFFF" />

        {/* Student Neck */}
        <Rect x="28" y="16" width="6" height="7" fill="url(#skinGrad)" />

        {/* Student Head / Face Profile */}
        <Circle cx="31" cy="13" r="8.5" fill="url(#skinGrad)" />
        {/* Friendly Facial Details */}
        <Circle cx="34" cy="12" r="1.5" fill="#1E293B" />
        <Path d="M33 9 C34 8 36 8 37 9" stroke="#451A03" strokeWidth="1" strokeLinecap="round" fill="none" />
        <Path d="M34 15 C35 16 36 15 37 14" stroke="#D97706" strokeWidth="1" strokeLinecap="round" fill="none" />

        {/* 3D Volumetric Styled Brown Hair */}
        <Path
          d="M23 12 C23 5 39 4 39 10 C39 14 36 15 33 15 C30 15 25 14 23 12 Z"
          fill="url(#hairGrad)"
        />
        {/* Front Hair Tufts / Fringe */}
        <Path d="M29 6 C33 4 38 6 40 10 L36 11 C34 9 31 8 29 9 Z" fill="#B45309" />
        <Path d="M24 11 C24 8 27 6 30 6" stroke="#B45309" strokeWidth="1" strokeLinecap="round" fill="none" />

        {/* Left Arm Swinging in Stride */}
        <Path d="M22 26 L17 38 L14 44" stroke="url(#hoodieGrad)" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx="14" cy="45" r="2.2" fill="url(#skinGrad)" />

        {/* Legs & Sneakers (Natural Bipedal Stride Engine) */}
        {isWalking ? (
          <G>
            {/* Front Stepping Leg */}
            <Path d="M25 50 L32 66 L38 80" stroke="url(#denimGrad)" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" />
            {/* Front Sneaker */}
            <Path d="M35 80 L44 80 C46 80 46 84 43 85 L34 85 Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1" />
            <Path d="M34 85 L44 85" stroke="#1E293B" strokeWidth="1.8" />
            <Path d="M38 80 L38 83" stroke="#2563EB" strokeWidth="1.2" />

            {/* Back Trailing Leg */}
            <Path d="M30 50 L24 64 L18 78" stroke="url(#denimGrad)" strokeWidth="4.8" strokeLinecap="round" strokeLinejoin="round" />
            {/* Back Sneaker */}
            <Path d="M16 78 L24 78 C26 78 26 82 23 83 L15 83 Z" fill="#E2E8F0" stroke="#1E293B" strokeWidth="1" />
            <Path d="M15 83 L24 83" stroke="#1E293B" strokeWidth="1.8" />
          </G>
        ) : (
          <G>
            {/* Standing Pose */}
            <Path d="M26 50 L28 66 L30 80" stroke="url(#denimGrad)" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M27 80 L36 80 C38 80 38 84 35 85 L26 85 Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1" />
            <Path d="M26 85 L36 85" stroke="#1E293B" strokeWidth="1.8" />

            <Path d="M32 50 L30 66 L27 79" stroke="url(#denimGrad)" strokeWidth="4.8" strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M24 79 L32 79 C34 79 34 83 31 84 L23 84 Z" fill="#E2E8F0" stroke="#1E293B" strokeWidth="1" />
            <Path d="M23 84 L32 84" stroke="#1E293B" strokeWidth="1.8" />
          </G>
        )}
      </Svg>
    </View>
  );
};

export default function TopicJourneyMap({
  courseId,
  courseTitle,
  phaseNumber,
  phaseTitle,
  topics: initialTopics,
  cgpa,
  email,
  isPhaseCompleted = false,
  onTopicComplete,
  onPhaseComplete,
  isFullScreen = false,
  onCloseFullScreen,
}: TopicJourneyMapProps) {
  const [topics, setTopics] = useState<CourseTopic[]>(initialTopics || []);
  const [selectedTopic, setSelectedTopic] = useState<CourseTopic | null>(null);
  const [activeModalTab, setActiveModalTab] = useState<'overview' | 'resources' | 'quiz'>('overview');

  // Topic Quiz State
  const [quizQuestionIdx, setQuizQuestionIdx] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  // 10-Question Phase Comprehensive Final Exam State
  const [showFinalExamModal, setShowFinalExamModal] = useState(false);
  const [finalExamQuestionIdx, setFinalExamQuestionIdx] = useState(0);
  const [finalExamAnswers, setFinalExamAnswers] = useState<Record<number, number>>({});
  const [finalExamSubmitted, setFinalExamSubmitted] = useState(false);
  const [finalExamScore, setFinalExamScore] = useState(0);
  const [phaseMasteredCelebration, setPhaseMasteredCelebration] = useState(isPhaseCompleted);

  // Walking Animation State
  const [isWalking, setIsWalking] = useState(false);
  const [completedNotification, setCompletedNotification] = useState<string | null>(null);

  // Animation values for student avatar position, bobbing and glowing aura
  const avatarAnim = useRef(new Animated.ValueXY({ x: 30, y: 15 })).current;
  const avatarBob = useRef(new Animated.Value(0)).current;
  const auraPulse = useRef(new Animated.Value(0)).current;

  // Node coordinate generator for winding Byju's/Duolingo trail
  const getNodeCoordinates = (index: number) => {
    const isEven = index % 2 === 0;
    // Left-aligned on even, right-aligned on odd
    const x = isEven ? 40 : MAP_WIDTH - 110;
    const y = index * NODE_HEIGHT + 20;
    return { x, y };
  };

  const allTopicsCompleted = topics.length > 0 && topics.every((t) => t.isCompleted);

  // Find currently active topic index (first unlocked topic that is not completed)
  const activeTopicIdx = Math.max(
    0,
    topics.findIndex((t) => !t.isCompleted && !t.isLocked)
  );

  // Total nodes count: topics + 1 final trophy exam milestone node
  const totalNodesCount = topics.length + 1;
  const finalMilestoneIdx = topics.length;

  // Update initial avatar placement when topics load
  useEffect(() => {
    if (topics.length > 0) {
      if (allTopicsCompleted) {
        // Avatar is at the grand finale trophy node
        const coords = getNodeCoordinates(finalMilestoneIdx);
        avatarAnim.setValue({ x: coords.x, y: coords.y - 45 });
      } else {
        const coords = getNodeCoordinates(activeTopicIdx >= 0 ? activeTopicIdx : 0);
        avatarAnim.setValue({ x: coords.x, y: coords.y - 45 });
      }
    }
  }, [topics.length, allTopicsCompleted]);

  // Handle Walking Animation from current node to target node (4.5s walk with glowing AURA)
  const animateAvatarWalk = (fromIdx: number, toIdx: number, onDone?: () => void) => {
    const from = getNodeCoordinates(fromIdx);
    const to = getNodeCoordinates(toIdx);

    setIsWalking(true);

    // Continuous walking bob up and down
    const bobLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(avatarBob, {
          toValue: -6,
          duration: 180,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(avatarBob, {
          toValue: 0,
          duration: 180,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ]),
      { iterations: 13 }
    );
    bobLoop.start();

    // Continuous pulsating Radiant AURA loop (cyan, electric blue & gold halo)
    const auraLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(auraPulse, {
          toValue: 1,
          duration: 450,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.timing(auraPulse, {
          toValue: 0,
          duration: 450,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
      ])
    );
    auraLoop.start();

    // Smooth traversal along the path: 4.5 seconds deliberate human walking journey with AURA
    Animated.timing(avatarAnim, {
      toValue: { x: to.x, y: to.y - 45 },
      duration: 4500,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      setIsWalking(false);
      avatarBob.setValue(0);
      auraLoop.stop();
      auraPulse.setValue(0);
      if (onDone) onDone();
    });
  };

  // Open Topic Modal
  const handleOpenTopic = (topic: CourseTopic) => {
    if (topic.isLocked) {
      Alert.alert(
        'Topic Locked 🔒',
        'Complete the prerequisite topic and score at least 60% on its quiz to unlock this step on the journey!'
      );
      return;
    }
    setSelectedTopic(topic);
    setActiveModalTab('overview');
    setQuizQuestionIdx(0);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);
  };

  // Handle Quiz Answer Option Selection
  const handleSelectOption = (questionId: number, optionIdx: number) => {
    if (quizSubmitted) return;
    setQuizAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  // Submit Topic Quiz
  const handleSubmitQuiz = () => {
    if (!selectedTopic) return;
    const questions = selectedTopic.quiz.questions;
    let correctCount = 0;

    questions.forEach((q) => {
      if (quizAnswers[q.id] === q.correctOption) {
        correctCount++;
      }
    });

    const percent = Math.round((correctCount / questions.length) * 100);
    setQuizScore(correctCount);
    setQuizSubmitted(true);

    if (percent >= 60) {
      // Passed the topic quiz!
      const currIdx = topics.findIndex((t) => t.id === selectedTopic.id);
      const nextIdx = currIdx + 1;

      // Update topic statuses
      const updated = topics.map((t, idx) => {
        if (idx === currIdx) {
          return { ...t, isCompleted: true };
        }
        if (idx === nextIdx) {
          return { ...t, isLocked: false };
        }
        return t;
      });

      setTopics(updated);

      if (onTopicComplete) {
        const nextId = nextIdx < topics.length ? topics[nextIdx].id : undefined;
        onTopicComplete(selectedTopic.id, nextId);
      }

      setCompletedNotification(
        `🎉 Mastered "${selectedTopic.title}"! Scored ${correctCount}/${questions.length} (${percent}%). Walking with Aura to next step...`
      );

      // Trigger walking backpack student animation with glowing Aura
      if (nextIdx < topics.length) {
        setTimeout(() => {
          animateAvatarWalk(currIdx, nextIdx, () => {
            setCompletedNotification(`🚀 Unlocked: ${topics[nextIdx].title}! Keep going!`);
          });
        }, 600);
      } else {
        // All topics complete! Walk to the Grand Finale Final Assessment Node!
        setTimeout(() => {
          animateAvatarWalk(currIdx, finalMilestoneIdx, () => {
            setCompletedNotification(`🏆 All topics mastered! Ready for the Phase Final Comprehensive Assessment!`);
          });
        }, 600);
      }
    }
  };

  // Generate 10 Questions for the Final Phase Comprehensive Assessment
  const finalExamQuestions: PhaseFinalQuestion[] = React.useMemo(() => {
    const list: PhaseFinalQuestion[] = [];
    let qId = 1;

    // Collect questions from all topics in this phase
    topics.forEach((top) => {
      if (top.quiz && top.quiz.questions) {
        top.quiz.questions.forEach((q) => {
          if (list.length < 10) {
            list.push({
              id: qId++,
              question: q.question,
              options: q.options,
              correctOption: q.correctOption,
              explanation: q.explanation || `Key engineering principle from ${top.title}.`,
              conceptTag: q.conceptTag || top.title,
            });
          }
        });
      }
    });

    // If fewer than 10 questions, synthesize high-yield curriculum questions
    const fallbacks = [
      {
        question: `In ${courseTitle}, what is the primary engineering tradeoff when optimizing computational throughput?`,
        options: [
          'Decreasing system reliability to eliminate caching layers',
          'Balancing latency and memory overhead against processing parallelism',
          'Avoiding algorithmic analysis and relying purely on hardware scaling',
          'Restricting asynchronous input/output operations entirely',
        ],
        correctOption: 1,
        explanation: 'Engineering architectures balance latency, cache hierarchy, and memory footprint.',
        conceptTag: 'System Optimization',
      },
      {
        question: `Which metric is critical for evaluating state transition safety in ${phaseTitle}?`,
        options: [
          'Unchecked concurrent thread access without mutual exclusion',
          'Deterministic invariance, race-free synchronization, and bounded latency',
          'Maximizing CPU spin-lock duration during busy-wait cycles',
          'Suppressing all hardware interrupt requests permanently',
        ],
        correctOption: 1,
        explanation: 'Safety criteria require race-freedom, invariant preservation, and bounded execution time.',
        conceptTag: 'Formal Verification',
      },
      {
        question: `What distinguishes an optimal scheduling or execution policy from a heuristic approach?`,
        options: [
          'An optimal policy provides a provable mathematical guarantee on minimum waiting/execution cost',
          'Heuristic policies always outperform analytical models in worst-case scenarios',
          'Optimal policies cannot be mathematically formulated or simulated',
          'There is no difference between heuristics and optimal formulations',
        ],
        correctOption: 0,
        explanation: 'Optimal policies have analytical guarantees (e.g. minimum average waiting time or minimal critical path).',
        conceptTag: 'Algorithm Design',
      },
      {
        question: `How does continuous competency pacing adapt to individual student velocity?`,
        options: [
          'It forces every student onto an identical rigid deadline schedule regardless of mastery',
          'It dynamizes remediation loops for low velocity and unlocks honors acceleration for high velocity',
          'It replaces university curriculum with arbitrary random topics',
          'It penalizes students who complete modules ahead of time',
        ],
        correctOption: 1,
        explanation: 'Competency-based pacing dynamically inserts booster reinforcement or honors acceleration tracks.',
        conceptTag: 'Continuous Pacing',
      },
    ];

    let fIdx = 0;
    while (list.length < 10 && fIdx < fallbacks.length) {
      const fb = fallbacks[fIdx++];
      list.push({
        id: qId++,
        question: fb.question,
        options: fb.options,
        correctOption: fb.correctOption,
        explanation: fb.explanation,
        conceptTag: fb.conceptTag,
      });
    }

    return list;
  }, [topics, courseTitle, phaseTitle]);

  // Handle Opening the Final Phase Comprehensive Exam
  const handleOpenFinalExam = () => {
    if (!allTopicsCompleted) {
      Alert.alert(
        'Final Exam Locked 🔒',
        `Complete all ${topics.length} topics on the journey path and master their quizzes to unlock the Phase Comprehensive Assessment!`
      );
      return;
    }
    setShowFinalExamModal(true);
    setFinalExamQuestionIdx(0);
    setFinalExamAnswers({});
    setFinalExamSubmitted(false);
    setFinalExamScore(0);
  };

  // Submit Final Phase Exam (10 Questions)
  const handleSubmitFinalExam = () => {
    let correctCount = 0;
    finalExamQuestions.forEach((q) => {
      if (finalExamAnswers[q.id] === q.correctOption) {
        correctCount++;
      }
    });

    const percent = Math.round((correctCount / finalExamQuestions.length) * 100);
    setFinalExamScore(correctCount);
    setFinalExamSubmitted(true);

    if (percent >= 70) {
      // Passed Phase Comprehensive Assessment!
      setPhaseMasteredCelebration(true);
      if (onPhaseComplete) {
        onPhaseComplete(phaseNumber);
      }
    }
  };

  // Pacing profile badge info
  const pacing = getPacingProfile(cgpa);
  const completedCount = topics.filter((t) => t.isCompleted).length;
  const progressPercent = Math.round((completedCount / (topics.length || 1)) * 100);

  const mainContent = (
    <View style={[styles.container, isFullScreen && styles.fullScreenContainer]}>
      {/* 1. Header Card: Phase Progress & Continuous Pacing Badge */}
      <View style={[styles.headerCard, isFullScreen && styles.fullScreenHeaderCard]}>
        {isFullScreen && (
          <View style={styles.topNavBackRow}>
            <TouchableOpacity
              style={styles.backToCurriculumBtn}
              onPress={onCloseFullScreen}
              activeOpacity={0.7}
            >
              <Text style={styles.backToCurriculumText}>← Back to Curriculum</Text>
            </TouchableOpacity>
            <View style={styles.fullScreenPill}>
              <Text style={styles.fullScreenPillText}>FULL-SCREEN JOURNEY</Text>
            </View>
          </View>
        )}

        <View style={styles.headerTopRow}>
          <View style={styles.phasePill}>
            <Text style={styles.phasePillText}>PHASE {phaseNumber}</Text>
          </View>
          <View style={[styles.pacingPill, { backgroundColor: `${pacing.badgeColor}15` }]}>
            <Text style={[styles.pacingPillText, { color: pacing.badgeColor }]}>
              ⚡ {pacing.badgeTitle.split('(')[0].trim()}
            </Text>
          </View>
        </View>

        <Text style={styles.phaseTitleText}>{phaseTitle}</Text>
        <Text style={styles.courseSubtitleText}>Course: {courseTitle}</Text>

        {/* Progress Bar & Milestone Text */}
        <View style={styles.progressContainer}>
          <View style={styles.progressInfoRow}>
            <Text style={styles.progressLabel}>Phase Route Mastery</Text>
            <Text style={styles.progressValue}>
              {completedCount} / {topics.length} Topics ({progressPercent}%)
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
          </View>
        </View>

        {/* 4.5s Walk Animation Test / Preview Stride with AURA Button */}
        {topics.length > 1 && (
          <TouchableOpacity
            style={[styles.walkPreviewBtn, isWalking && styles.walkPreviewBtnDisabled]}
            disabled={isWalking}
            onPress={() => {
              const nextIdx = (activeTopicIdx + 1) % totalNodesCount;
              animateAvatarWalk(activeTopicIdx, nextIdx, () => {
                if (nextIdx === finalMilestoneIdx) {
                  setCompletedNotification(`🏆 Arrived at Grand Finale Milestone: Phase Comprehensive Final Exam!`);
                } else {
                  setCompletedNotification(`🎯 Arrived at Topic ${nextIdx + 1}: ${topics[nextIdx]?.title || ''}`);
                }
              });
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.walkPreviewBtnText}>
              {isWalking
                ? '⚡ Walking with Radiant Aura... 🎒 (4.5s Stride)'
                : '🚶 Walk to Next Topic (4.5s Stride with Aura)'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Active Celebration Notification Banner */}
        {completedNotification && (
          <View style={styles.notificationBanner}>
            <Text style={styles.notificationText}>{completedNotification}</Text>
            <TouchableOpacity onPress={() => setCompletedNotification(null)}>
              <Text style={styles.notificationClose}>✕</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* 2. Visual Journey Winding Trail (Duolingo / EdTech Highway) */}
      <View style={[styles.trailCard, isFullScreen && styles.fullScreenTrailCard]}>
        <View style={styles.trailHeader}>
          <Text style={styles.trailHeaderTitle}>🗺️ Interactive Learning Route</Text>
          <Text style={styles.trailHeaderSubtitle}>
            Tap any topic to study overview, code &amp; resources, and take the quiz. Master all topics to reach the Final Exam 🏆!
          </Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.mapScroll,
            { height: totalNodesCount * NODE_HEIGHT + 120 },
          ]}
        >
          {/* SVG Connecting Ribbon Road Tracks */}
          <Svg style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="completedLine" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor="#10B981" />
                <Stop offset="100%" stopColor="#3B82F6" />
              </LinearGradient>
              <LinearGradient id="trophyLine" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor="#3B82F6" />
                <Stop offset="100%" stopColor="#F59E0B" />
              </LinearGradient>
            </Defs>

            {/* Roads connecting topic nodes */}
            {topics.map((topic, idx) => {
              const start = getNodeCoordinates(idx);
              const end = getNodeCoordinates(idx + 1);
              const isDone = topic.isCompleted;

              // Cubic bezier curve between alternating nodes
              const pathD = `M ${start.x + 35} ${start.y + 35} C ${start.x + 35} ${
                start.y + 90
              }, ${end.x + 35} ${end.y - 20}, ${end.x + 35} ${end.y + 35}`;

              const isFinalSegment = idx === topics.length - 1;

              return (
                <G key={`road_${idx}`}>
                  {/* Wide Road Ribbon Base */}
                  <Path
                    d={pathD}
                    stroke="#E2E8F0"
                    strokeWidth={22}
                    strokeLinecap="round"
                    fill="none"
                  />
                  {/* Road Center Dashed Guide Line */}
                  <Path
                    d={pathD}
                    stroke="#CBD5E1"
                    strokeWidth={2}
                    strokeDasharray="5, 5"
                    strokeLinecap="round"
                    fill="none"
                  />
                  {/* Mastered Progress Road Overlay (Emerald / Gold for final) */}
                  {isDone && (
                    <Path
                      d={pathD}
                      stroke={isFinalSegment && allTopicsCompleted ? 'url(#trophyLine)' : '#10B981'}
                      strokeWidth={8}
                      strokeLinecap="round"
                      fill="none"
                    />
                  )}
                </G>
              );
            })}
          </Svg>

          {/* Interactive Topic Nodes on the Trail */}
          {topics.map((topic, idx) => {
            const coords = getNodeCoordinates(idx);
            const isCompleted = topic.isCompleted;
            const isUnlocked = !topic.isLocked;
            const isCurrent = isUnlocked && !isCompleted;

            return (
              <TouchableOpacity
                key={topic.id}
                style={[
                  styles.nodeContainer,
                  {
                    left: coords.x,
                    top: coords.y,
                  },
                ]}
                activeOpacity={isUnlocked ? 0.8 : 1}
                onPress={() => handleOpenTopic(topic)}
              >
                {/* Node Circular Badge */}
                <View
                  style={[
                    styles.nodeCircle,
                    isCompleted && styles.nodeCircleCompleted,
                    isCurrent && styles.nodeCircleCurrent,
                    !isUnlocked && styles.nodeCircleLocked,
                  ]}
                >
                  <Text
                    style={[
                      styles.nodeIcon,
                      isCompleted && styles.nodeIconCompleted,
                      isCurrent && styles.nodeIconCurrent,
                      !isUnlocked && styles.nodeIconLocked,
                    ]}
                  >
                    {isCompleted ? '✓' : isUnlocked ? (idx === 0 ? '🚀' : '📖') : '🔒'}
                  </Text>
                </View>

                {/* Topic Metadata Box beside the node */}
                <View
                  style={[
                    styles.nodeMetaBox,
                    idx % 2 === 0 ? styles.metaBoxRight : styles.metaBoxLeft,
                  ]}
                >
                  <View style={styles.nodeMetaHeader}>
                    <Text style={styles.topicStepBadge}>TOPIC {idx + 1}</Text>
                    <Text style={styles.topicDurationText}>⏱️ {topic.estimatedMinutes}m</Text>
                  </View>
                  <Text style={styles.nodeTitleText} numberOfLines={2}>
                    {topic.title}
                  </Text>
                  <Text
                    style={[
                      styles.nodeStatusBadge,
                      isCompleted && styles.nodeStatusCompleted,
                      isCurrent && styles.nodeStatusCurrent,
                      !isUnlocked && styles.nodeStatusLocked,
                    ]}
                  >
                    {isCompleted
                      ? '✓ Mastered'
                      : isCurrent
                      ? '⚡ Tap to Learn'
                      : '🔒 Complete prior topic'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}

          {/* =================================================================
              GRAND FINALE MILESTONE NODE 🏆: IN-MAP FINAL PHASE ASSESSMENT
          ================================================================= */}
          {(() => {
            const finalCoords = getNodeCoordinates(finalMilestoneIdx);
            const isEven = finalMilestoneIdx % 2 === 0;

            return (
              <TouchableOpacity
                key="grand_finale_milestone"
                style={[
                  styles.nodeContainer,
                  {
                    left: finalCoords.x,
                    top: finalCoords.y,
                  },
                ]}
                activeOpacity={allTopicsCompleted ? 0.8 : 1}
                onPress={handleOpenFinalExam}
              >
                {/* Trophy Node Circular Badge */}
                <View
                  style={[
                    styles.nodeCircle,
                    styles.trophyNodeCircle,
                    allTopicsCompleted && styles.trophyNodeCircleUnlocked,
                    phaseMasteredCelebration && styles.trophyNodeCircleMastered,
                  ]}
                >
                  <Text style={styles.trophyNodeIcon}>
                    {allTopicsCompleted ? '🏆' : '🔒'}
                  </Text>
                </View>

                {/* Trophy Metadata Box beside the node */}
                <View
                  style={[
                    styles.nodeMetaBox,
                    styles.trophyMetaBox,
                    isEven ? styles.metaBoxRight : styles.metaBoxLeft,
                    allTopicsCompleted && styles.trophyMetaBoxUnlocked,
                  ]}
                >
                  <View style={styles.nodeMetaHeader}>
                    <Text style={[styles.topicStepBadge, { color: '#B45309' }]}>GRAND FINALE</Text>
                    <Text style={styles.topicDurationText}>10 Questions</Text>
                  </View>
                  <Text style={styles.nodeTitleText} numberOfLines={2}>
                    {`Phase ${phaseNumber} Comprehensive Exam`}
                  </Text>
                  <Text
                    style={[
                      styles.nodeStatusBadge,
                      allTopicsCompleted ? styles.trophyStatusUnlocked : styles.nodeStatusLocked,
                    ]}
                  >
                    {phaseMasteredCelebration
                      ? '🌟 Phase Mastered!'
                      : allTopicsCompleted
                      ? '⚡ Tap to Take Final Exam'
                      : `🔒 Complete all ${topics.length} topics`}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })()}

          {/* =================================================================
              ANIMATED STUDENT AVATAR WITH BACKPACK & RADIANT GLOWING AURA
          ================================================================= */}
          <Animated.View
            style={[
              styles.avatarContainer,
              {
                left: avatarAnim.x,
                top: avatarAnim.y,
                transform: [{ translateY: avatarBob }],
              },
            ]}
          >
            <View style={styles.avatarSpeechBubble}>
              <Text style={styles.avatarSpeechBubbleText}>
                {isWalking
                  ? '⚡ Walking with Aura... 🎒'
                  : allTopicsCompleted
                  ? '🏆 Ready for Final Exam!'
                  : 'You are here 📍'}
              </Text>
              <View style={styles.avatarSpeechBubblePointer} />
            </View>
            <BackpackStudentAvatar
              isWalking={isWalking}
              auraPulse={auraPulse}
              isTrophyStage={allTopicsCompleted}
            />
          </Animated.View>
        </ScrollView>
      </View>

      {/* =====================================================================
          3. DEDICATED TOPIC LEARNING & ASSESSMENT MODAL (Overview | Resources | Quiz)
      ===================================================================== */}
      {selectedTopic && (
        <Modal
          visible={!!selectedTopic}
          animationType="slide"
          transparent={false}
          onRequestClose={() => setSelectedTopic(null)}
        >
          <View style={styles.modalSafeArea}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderInfo}>
                <Text style={styles.modalPhaseTag}>
                  PHASE {phaseNumber} • TOPIC {selectedTopic.topicNumber}
                </Text>
                <Text style={styles.modalTopicTitle} numberOfLines={2}>
                  {selectedTopic.title}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedTopic(null)}
              >
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Modal Tabs: Overview | Resources | Quiz */}
            <View style={styles.tabBar}>
              <TouchableOpacity
                style={[styles.tabItem, activeModalTab === 'overview' && styles.tabItemActive]}
                onPress={() => setActiveModalTab('overview')}
              >
                <Text
                  style={[
                    styles.tabItemText,
                    activeModalTab === 'overview' && styles.tabItemTextActive,
                  ]}
                >
                  📖 Overview
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabItem, activeModalTab === 'resources' && styles.tabItemActive]}
                onPress={() => setActiveModalTab('resources')}
              >
                <Text
                  style={[
                    styles.tabItemText,
                    activeModalTab === 'resources' && styles.tabItemTextActive,
                  ]}
                >
                  💻 Resources ({selectedTopic.resources.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabItem, activeModalTab === 'quiz' && styles.tabItemActive]}
                onPress={() => setActiveModalTab('quiz')}
              >
                <Text
                  style={[
                    styles.tabItemText,
                    activeModalTab === 'quiz' && styles.tabItemTextActive,
                  ]}
                >
                  🎯 Topic Quiz ({selectedTopic.quiz.questions.length})
                </Text>
              </TouchableOpacity>
            </View>

            {/* Tab 1: Topic Overview */}
            {activeModalTab === 'overview' && (
              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                <View style={styles.overviewSection}>
                  <Text style={styles.sectionHeading}>Conceptual Foundation</Text>
                  <Text style={styles.overviewBodyText}>{selectedTopic.overview}</Text>
                </View>

                <View style={styles.overviewHighlightCard}>
                  <Text style={styles.highlightTitle}>💡 Key Engineering Takeaway</Text>
                  <Text style={styles.highlightText}>{selectedTopic.shortSummary}</Text>
                </View>

                <TouchableOpacity
                  style={styles.actionForwardBtn}
                  onPress={() => setActiveModalTab('resources')}
                >
                  <Text style={styles.actionForwardBtnText}>Explore Code &amp; Resources →</Text>
                </TouchableOpacity>
                <View style={{ height: 40 }} />
              </ScrollView>
            )}

            {/* Tab 2: Code Snippets & Resources */}
            {activeModalTab === 'resources' && (
              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                <Text style={styles.sectionHeading}>Curated Study Materials</Text>

                {selectedTopic.resources.map((res, rIdx) => (
                  <View key={`res_${rIdx}`} style={styles.resourceCard}>
                    <View style={styles.resourceBadgeRow}>
                      <View style={styles.resourceTypeBadge}>
                        <Text style={styles.resourceTypeText}>{res.type}</Text>
                      </View>
                    </View>
                    <Text style={styles.resourceTitle}>{res.title}</Text>
                    <Text style={styles.resourceSummary}>{res.summary}</Text>

                    {res.codeSnippet && (
                      <View style={styles.codeSnippetContainer}>
                        <View style={styles.codeHeader}>
                          <Text style={styles.codeHeaderLang}>Source / Implementation</Text>
                        </View>
                        <Text style={styles.codeText}>{res.codeSnippet}</Text>
                      </View>
                    )}
                  </View>
                ))}

                <TouchableOpacity
                  style={[styles.actionForwardBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => setActiveModalTab('quiz')}
                >
                  <Text style={styles.actionForwardBtnText}>Take Topic Quiz (3 Questions) →</Text>
                </TouchableOpacity>
                <View style={{ height: 40 }} />
              </ScrollView>
            )}

            {/* Tab 3: Dedicated Topic Quiz */}
            {activeModalTab === 'quiz' && (
              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                {!quizSubmitted ? (
                  <View>
                    <View style={styles.quizProgressBarRow}>
                      <Text style={styles.quizStepCounter}>
                        Question {quizQuestionIdx + 1} of {selectedTopic.quiz.questions.length}
                      </Text>
                      <Text style={styles.quizCriteriaPill}>60% required to pass</Text>
                    </View>

                    {/* Active Question Card */}
                    {(() => {
                      const q = selectedTopic.quiz.questions[quizQuestionIdx];
                      const selectedOpt = quizAnswers[q.id];

                      return (
                        <View style={styles.questionCard}>
                          <View style={styles.conceptBadge}>
                            <Text style={styles.conceptBadgeText}>🏷️ {q.conceptTag}</Text>
                          </View>
                          <Text style={styles.questionTitle}>{q.question}</Text>

                          {/* Options */}
                          <View style={styles.optionsList}>
                            {q.options.map((opt, oIdx) => {
                              const isChosen = selectedOpt === oIdx;

                              return (
                                <TouchableOpacity
                                  key={`opt_${oIdx}`}
                                  style={[
                                    styles.optionBtn,
                                    isChosen && styles.optionBtnSelected,
                                  ]}
                                  onPress={() => handleSelectOption(q.id, oIdx)}
                                  activeOpacity={0.7}
                                >
                                  <View
                                    style={[
                                      styles.optionRadio,
                                      isChosen && styles.optionRadioSelected,
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        styles.optionRadioText,
                                        isChosen && styles.optionRadioTextSelected,
                                      ]}
                                    >
                                      {String.fromCharCode(65 + oIdx)}
                                    </Text>
                                  </View>
                                  <Text
                                    style={[
                                      styles.optionLabel,
                                      isChosen && styles.optionLabelSelected,
                                    ]}
                                  >
                                    {opt}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>

                          {/* Next / Previous Controls */}
                          <View style={styles.quizNavRow}>
                            <TouchableOpacity
                              style={[
                                styles.quizNavBtnPrev,
                                quizQuestionIdx === 0 && styles.quizNavBtnDisabled,
                              ]}
                              disabled={quizQuestionIdx === 0}
                              onPress={() => setQuizQuestionIdx((prev) => Math.max(0, prev - 1))}
                            >
                              <Text style={styles.quizNavBtnPrevText}>← Previous</Text>
                            </TouchableOpacity>

                            {quizQuestionIdx < selectedTopic.quiz.questions.length - 1 ? (
                              <TouchableOpacity
                                style={styles.quizNavBtnNext}
                                onPress={() =>
                                  setQuizQuestionIdx((prev) =>
                                    Math.min(selectedTopic.quiz.questions.length - 1, prev + 1)
                                  )
                                }
                              >
                                <Text style={styles.quizNavBtnNextText}>Next →</Text>
                              </TouchableOpacity>
                            ) : (
                              <TouchableOpacity
                                style={styles.quizSubmitBtn}
                                onPress={handleSubmitQuiz}
                              >
                                <Text style={styles.quizSubmitBtnText}>Submit Quiz 🎯</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      );
                    })()}
                  </View>
                ) : (
                  /* Quiz Result Card */
                  <View style={styles.resultCard}>
                    <Text style={styles.resultEmoji}>{quizScore >= 2 ? '🎉' : '📚'}</Text>
                    <Text style={styles.resultHeading}>
                      {quizScore >= 2 ? 'Topic Mastered!' : 'Needs Revision'}
                    </Text>
                    <Text style={styles.resultScoreText}>
                      You scored {quizScore} / {selectedTopic.quiz.questions.length} (
                      {Math.round((quizScore / selectedTopic.quiz.questions.length) * 100)}%)
                    </Text>

                    <Text style={styles.resultExplanation}>
                      {quizScore >= 2
                        ? 'Outstanding! You have proven competency on this topic. The backpack student is walking with radiant aura to the next milestone!'
                        : 'A score of at least 60% (2/3 correct) is required to unlock the next topic. Review the concept overview and retry.'}
                    </Text>

                    {/* Question-by-Question Explanations */}
                    <View style={styles.answerReviewSection}>
                      <Text style={styles.reviewHeading}>Question Review:</Text>
                      {selectedTopic.quiz.questions.map((q, idx) => {
                        const userAns = quizAnswers[q.id];
                        const isCorrect = userAns === q.correctOption;

                        return (
                          <View key={`rev_${q.id}`} style={styles.reviewItem}>
                            <Text style={styles.reviewQuestionTitle}>
                              {idx + 1}. {q.question}
                            </Text>
                            <Text
                              style={[
                                styles.reviewStatus,
                                isCorrect ? styles.reviewStatusCorrect : styles.reviewStatusWrong,
                              ]}
                            >
                              {isCorrect ? '✓ Correct' : '✗ Incorrect'}
                            </Text>
                            <Text style={styles.reviewExplanationText}>
                              Explanation: {q.explanation}
                            </Text>
                          </View>
                        );
                      })}
                    </View>

                    {quizScore >= 2 ? (
                      <TouchableOpacity
                        style={styles.resultDoneBtn}
                        onPress={() => setSelectedTopic(null)}
                      >
                        <Text style={styles.resultDoneBtnText}>
                          Back to Journey Map →
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        style={[styles.resultDoneBtn, { backgroundColor: '#F59E0B' }]}
                        onPress={() => {
                          setQuizSubmitted(false);
                          setQuizAnswers({});
                          setQuizQuestionIdx(0);
                        }}
                      >
                        <Text style={styles.resultDoneBtnText}>
                          🔄 Retry Topic Quiz
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
                <View style={{ height: 40 }} />
              </ScrollView>
            )}
          </View>
        </Modal>
      )}

      {/* =====================================================================
          4. IN-MAP 10-QUESTION FINAL PHASE COMPREHENSIVE ASSESSMENT MODAL 🏆
      ===================================================================== */}
      <Modal
        visible={showFinalExamModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowFinalExamModal(false)}
      >
        <SafeAreaView style={styles.modalSafeArea}>
          <StatusBar barStyle="dark-content" />
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderInfo}>
              <Text style={[styles.modalPhaseTag, { color: '#B45309' }]}>
                🏆 GRAND FINALE • PHASE {phaseNumber}
              </Text>
              <Text style={styles.modalTopicTitle} numberOfLines={2}>
                Comprehensive Phase Assessment (10 Questions)
              </Text>
            </View>
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setShowFinalExamModal(false)}
            >
              <Text style={styles.modalCloseText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
            {!finalExamSubmitted ? (
              <View>
                {/* Progress & Pass Criteria Bar */}
                <View style={styles.quizProgressBarRow}>
                  <Text style={styles.quizStepCounter}>
                    Question {finalExamQuestionIdx + 1} of {finalExamQuestions.length}
                  </Text>
                  <Text style={styles.quizCriteriaPill}>70% required to pass (7/10)</Text>
                </View>

                {/* 10-Question Navigator Pills */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.questionNavPillScroll}
                >
                  {finalExamQuestions.map((fq, idx) => {
                    const isAnswered = finalExamAnswers[fq.id] !== undefined;
                    const isCurrent = idx === finalExamQuestionIdx;

                    return (
                      <TouchableOpacity
                        key={`nav_p_${idx}`}
                        style={[
                          styles.navPill,
                          isAnswered && styles.navPillAnswered,
                          isCurrent && styles.navPillCurrent,
                        ]}
                        onPress={() => setFinalExamQuestionIdx(idx)}
                      >
                        <Text
                          style={[
                            styles.navPillText,
                            isAnswered && styles.navPillTextAnswered,
                            isCurrent && styles.navPillTextCurrent,
                          ]}
                        >
                          {idx + 1}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {/* Active Final Exam Question Card */}
                {(() => {
                  const q = finalExamQuestions[finalExamQuestionIdx];
                  const selectedOpt = finalExamAnswers[q.id];

                  return (
                    <View style={styles.questionCard}>
                      <View style={styles.conceptBadge}>
                        <Text style={styles.conceptBadgeText}>🏷️ {q.conceptTag}</Text>
                      </View>
                      <Text style={styles.questionTitle}>{q.question}</Text>

                      {/* Options */}
                      <View style={styles.optionsList}>
                        {q.options.map((opt, oIdx) => {
                          const isChosen = selectedOpt === oIdx;

                          return (
                            <TouchableOpacity
                              key={`fopt_${oIdx}`}
                              style={[
                                styles.optionBtn,
                                isChosen && styles.optionBtnSelected,
                              ]}
                              onPress={() =>
                                setFinalExamAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: oIdx,
                                }))
                              }
                              activeOpacity={0.7}
                            >
                              <View
                                style={[
                                  styles.optionRadio,
                                  isChosen && styles.optionRadioSelected,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.optionRadioText,
                                    isChosen && styles.optionRadioTextSelected,
                                  ]}
                                >
                                  {String.fromCharCode(65 + oIdx)}
                                </Text>
                              </View>
                              <Text
                                style={[
                                  styles.optionLabel,
                                  isChosen && styles.optionLabelSelected,
                                ]}
                              >
                                {opt}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      {/* Question Navigation Buttons */}
                      <View style={styles.quizNavRow}>
                        <TouchableOpacity
                          style={[
                            styles.quizNavBtnPrev,
                            finalExamQuestionIdx === 0 && styles.quizNavBtnDisabled,
                          ]}
                          disabled={finalExamQuestionIdx === 0}
                          onPress={() =>
                            setFinalExamQuestionIdx((prev) => Math.max(0, prev - 1))
                          }
                        >
                          <Text style={styles.quizNavBtnPrevText}>← Previous</Text>
                        </TouchableOpacity>

                        {finalExamQuestionIdx < finalExamQuestions.length - 1 ? (
                          <TouchableOpacity
                            style={styles.quizNavBtnNext}
                            onPress={() =>
                              setFinalExamQuestionIdx((prev) =>
                                Math.min(finalExamQuestions.length - 1, prev + 1)
                              )
                            }
                          >
                            <Text style={styles.quizNavBtnNextText}>Next →</Text>
                          </TouchableOpacity>
                        ) : (
                          <TouchableOpacity
                            style={[
                              styles.quizSubmitBtn,
                              Object.keys(finalExamAnswers).length < finalExamQuestions.length && {
                                backgroundColor: '#F59E0B',
                              },
                            ]}
                            onPress={handleSubmitFinalExam}
                          >
                            <Text style={styles.quizSubmitBtnText}>
                              Submit Final Exam 🎯 ({Object.keys(finalExamAnswers).length}/10)
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })()}
              </View>
            ) : (
              /* Final Exam Result Card */
              <View style={styles.resultCard}>
                <Text style={styles.resultEmoji}>{finalExamScore >= 7 ? '🏆' : '⚠️'}</Text>
                <Text style={styles.resultHeading}>
                  {finalExamScore >= 7 ? `Phase ${phaseNumber} Mastered!` : 'Requires Further Study'}
                </Text>
                <Text style={styles.resultScoreText}>
                  You scored {finalExamScore} / {finalExamQuestions.length} (
                  {Math.round((finalExamScore / finalExamQuestions.length) * 100)}%)
                </Text>

                <Text style={styles.resultExplanation}>
                  {finalExamScore >= 7
                    ? `Congratulations! You have satisfied NBA/NAAC outcome-based criteria for Phase ${phaseNumber}. The student avatar is celebrating at the Grand Finale Milestone!`
                    : 'A minimum score of 70% (7/10 correct) is required to certify mastery of this phase. Review the questions below and retake the final assessment.'}
                </Text>

                {/* Review section */}
                <View style={styles.answerReviewSection}>
                  <Text style={styles.reviewHeading}>Comprehensive Question Review:</Text>
                  {finalExamQuestions.map((q, idx) => {
                    const userAns = finalExamAnswers[q.id];
                    const isCorrect = userAns === q.correctOption;

                    return (
                      <View key={`frev_${q.id}`} style={styles.reviewItem}>
                        <Text style={styles.reviewQuestionTitle}>
                          {idx + 1}. {q.question}
                        </Text>
                        <Text
                          style={[
                            styles.reviewStatus,
                            isCorrect ? styles.reviewStatusCorrect : styles.reviewStatusWrong,
                          ]}
                        >
                          {isCorrect ? '✓ Correct' : '✗ Incorrect'}
                        </Text>
                        <Text style={styles.reviewExplanationText}>
                          Explanation: {q.explanation}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                {finalExamScore >= 7 ? (
                  <TouchableOpacity
                    style={[styles.resultDoneBtn, { backgroundColor: '#10B981' }]}
                    onPress={() => {
                      setShowFinalExamModal(false);
                      if (onCloseFullScreen) onCloseFullScreen();
                    }}
                  >
                    <Text style={styles.resultDoneBtnText}>
                      🌟 Claim Phase Mastery &amp; Return →
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.resultDoneBtn, { backgroundColor: '#F59E0B' }]}
                    onPress={() => {
                      setFinalExamSubmitted(false);
                      setFinalExamAnswers({});
                      setFinalExamQuestionIdx(0);
                    }}
                  >
                    <Text style={styles.resultDoneBtnText}>
                      🔄 Retake Final Phase Exam
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
            <View style={{ height: 40 }} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );

  if (isFullScreen) {
    return (
      <SafeAreaView style={styles.fullScreenSafeArea}>
        <StatusBar barStyle="dark-content" />
        {mainContent}
      </SafeAreaView>
    );
  }

  return mainContent;
}

const styles = StyleSheet.create({
  container: {
    marginVertical: Spacing.sm,
  },
  fullScreenSafeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  fullScreenContainer: {
    flex: 1,
    marginVertical: 0,
    backgroundColor: '#F8FAFC',
  },
  // 1. Header Card Styles (Clean Human EdTech Card)
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Shadows.small,
  },
  fullScreenHeaderCard: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.xs,
  },
  topNavBackRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backToCurriculumBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: Radii.sm,
    backgroundColor: '#F1F5F9',
  },
  backToCurriculumText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },
  fullScreenPill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  fullScreenPillText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#2563EB',
    letterSpacing: 0.5,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  phasePill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  phasePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1D4ED8',
    letterSpacing: 0.5,
  },
  pacingPill: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pacingPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  phaseTitleText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 4,
  },
  courseSubtitleText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    marginBottom: Spacing.sm,
  },
  progressContainer: {
    marginTop: Spacing.xs,
  },
  progressInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  progressValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10B981',
  },
  progressTrack: {
    height: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: Radii.full,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: Radii.full,
  },
  walkPreviewBtn: {
    marginTop: Spacing.sm,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: Radii.md,
    paddingVertical: 8,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walkPreviewBtnDisabled: {
    opacity: 0.6,
  },
  walkPreviewBtnText: {
    color: '#1D4ED8',
    fontSize: 12,
    fontWeight: '800',
  },
  notificationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginTop: Spacing.sm,
  },
  notificationText: {
    flex: 1,
    fontSize: 12,
    color: '#065F46',
    fontWeight: '600',
  },
  notificationClose: {
    fontSize: 14,
    color: '#065F46',
    paddingHorizontal: 6,
    fontWeight: 'bold',
  },

  // 2. Trail Map Styles
  trailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Shadows.small,
  },
  fullScreenTrailCard: {
    flex: 1,
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
  },
  trailHeader: {
    marginBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: Spacing.sm,
  },
  trailHeaderTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  trailHeaderSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  mapScroll: {
    position: 'relative',
    width: '100%',
  },
  nodeContainer: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
  },
  nodeCircle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.small,
  },
  nodeCircleCompleted: {
    backgroundColor: '#10B981',
    borderColor: '#059669',
  },
  nodeCircleCurrent: {
    backgroundColor: '#FFFFFF',
    borderColor: '#3B82F6',
    borderWidth: 4,
  },
  nodeCircleLocked: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
  },
  nodeIcon: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
  },
  nodeIconCompleted: {
    color: '#FFFFFF',
  },
  nodeIconCurrent: {
    color: '#3B82F6',
  },
  nodeIconLocked: {
    color: '#94A3B8',
  },

  // Grand Finale Milestone Styles 🏆
  trophyNodeCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  trophyNodeCircleUnlocked: {
    borderColor: '#F59E0B',
    backgroundColor: '#FEF3C7',
    elevation: 4,
    shadowColor: '#F59E0B',
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  trophyNodeCircleMastered: {
    borderColor: '#10B981',
    backgroundColor: '#ECFDF5',
  },
  trophyNodeIcon: {
    fontSize: 30,
  },
  trophyMetaBox: {
    borderLeftWidth: 3,
    borderLeftColor: '#CBD5E1',
  },
  trophyMetaBoxUnlocked: {
    borderLeftColor: '#F59E0B',
    backgroundColor: '#FFFBEB',
  },
  trophyStatusUnlocked: {
    color: '#D97706',
    fontWeight: '800',
  },

  nodeMetaBox: {
    position: 'absolute',
    width: 175,
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Shadows.small,
  },
  metaBoxRight: {
    left: 76,
  },
  metaBoxLeft: {
    right: 76,
  },
  nodeMetaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  topicStepBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: '#2563EB',
  },
  topicDurationText: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
  },
  nodeTitleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 16,
  },
  nodeStatusBadge: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 3,
  },
  nodeStatusCompleted: {
    color: '#10B981',
  },
  nodeStatusCurrent: {
    color: '#2563EB',
  },
  nodeStatusLocked: {
    color: '#94A3B8',
  },

  // Avatar & Radiant AURA Styles
  avatarContainer: {
    position: 'absolute',
    zIndex: 20,
    alignItems: 'center',
    width: 70,
  },
  avatarWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  auraGlowContainer: {
    position: 'absolute',
    top: -16,
    left: -18,
    zIndex: -1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restingAuraGlow: {
    position: 'absolute',
    top: -6,
    left: -7,
    zIndex: -1,
  },
  avatarSpeechBubble: {
    backgroundColor: '#0F172A',
    borderRadius: Radii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 4,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  avatarSpeechBubbleText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    textAlign: 'center',
  },
  avatarSpeechBubblePointer: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderBottomWidth: 0,
    borderTopWidth: 4,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#0F172A',
    alignSelf: 'center',
    marginTop: -1,
  },

  // 3. Topic Modal Styles
  modalSafeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalHeaderInfo: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  modalPhaseTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#3B82F6',
    letterSpacing: 0.5,
  },
  modalTopicTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    fontSize: 16,
    color: '#475569',
    fontWeight: 'bold',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tabItem: {
    flex: 1,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: '#3B82F6',
  },
  tabItemText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  tabItemTextActive: {
    color: '#3B82F6',
    fontWeight: '800',
  },
  modalBody: {
    flex: 1,
    padding: Spacing.lg,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: Spacing.sm,
  },
  overviewSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: Spacing.md,
    ...Shadows.small,
  },
  overviewBodyText: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 22,
  },
  overviewHighlightCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
    marginBottom: Spacing.lg,
  },
  highlightTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E3A8A',
    marginBottom: 4,
  },
  highlightText: {
    fontSize: 13,
    color: '#1E40AF',
    lineHeight: 18,
  },
  actionForwardBtn: {
    backgroundColor: '#3B82F6',
    borderRadius: Radii.md,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    ...Shadows.small,
  },
  actionForwardBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  // Resource Cards
  resourceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: Spacing.md,
    ...Shadows.small,
  },
  resourceBadgeRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  resourceTypeBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.sm,
  },
  resourceTypeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  resourceTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  resourceSummary: {
    fontSize: 12,
    color: '#64748B',
    marginVertical: 4,
    lineHeight: 18,
  },
  codeSnippetContainer: {
    backgroundColor: '#0F172A',
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginTop: 6,
  },
  codeHeader: {
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
    paddingBottom: 4,
    marginBottom: 6,
  },
  codeHeaderLang: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
  },
  codeText: {
    fontFamily: 'monospace',
    fontSize: 11,
    color: '#38BDF8',
    lineHeight: 16,
  },

  // Quiz & Final Exam Styles
  quizProgressBarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  quizStepCounter: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  quizCriteriaPill: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  questionNavPillScroll: {
    paddingVertical: Spacing.xs,
    marginBottom: Spacing.md,
  },
  navPill: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  navPillAnswered: {
    backgroundColor: '#10B981',
    borderColor: '#059669',
  },
  navPillCurrent: {
    borderColor: '#2563EB',
    borderWidth: 2.5,
  },
  navPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  navPillTextAnswered: {
    color: '#FFFFFF',
  },
  navPillTextCurrent: {
    color: '#2563EB',
    fontWeight: '800',
  },
  questionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Shadows.small,
  },
  conceptBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    marginBottom: Spacing.xs,
  },
  conceptBadgeText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  questionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 22,
    marginBottom: Spacing.md,
  },
  optionsList: {
    marginBottom: Spacing.md,
  },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    marginBottom: Spacing.xs,
  },
  optionBtnSelected: {
    borderColor: '#3B82F6',
    backgroundColor: '#EFF6FF',
  },
  optionRadio: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  optionRadioSelected: {
    borderColor: '#3B82F6',
    backgroundColor: '#3B82F6',
  },
  optionRadioText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
  },
  optionRadioTextSelected: {
    color: '#FFFFFF',
  },
  optionLabel: {
    flex: 1,
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
  },
  optionLabelSelected: {
    color: '#1E3A8A',
    fontWeight: '700',
  },
  quizNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  quizNavBtnPrev: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  quizNavBtnPrevText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  quizNavBtnNext: {
    backgroundColor: '#3B82F6',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radii.md,
  },
  quizNavBtnNextText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  quizNavBtnDisabled: {
    opacity: 0.5,
  },
  quizSubmitBtn: {
    backgroundColor: '#10B981',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radii.md,
  },
  quizSubmitBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  // Result Card
  resultCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Shadows.small,
  },
  resultEmoji: {
    fontSize: 48,
    marginBottom: Spacing.xs,
  },
  resultHeading: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  resultScoreText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B82F6',
    marginVertical: Spacing.xs,
  },
  resultExplanation: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  answerReviewSection: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  reviewHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: Spacing.xs,
  },
  reviewItem: {
    backgroundColor: '#F8FAFC',
    borderRadius: Radii.sm,
    padding: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  reviewQuestionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  reviewStatus: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  reviewStatusCorrect: {
    color: '#10B981',
  },
  reviewStatusWrong: {
    color: '#EF4444',
  },
  reviewExplanationText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  resultDoneBtn: {
    backgroundColor: '#3B82F6',
    width: '100%',
    paddingVertical: Spacing.md,
    borderRadius: Radii.md,
    alignItems: 'center',
  },
  resultDoneBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
