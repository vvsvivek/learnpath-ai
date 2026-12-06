import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Shadows, Radii, Spacing } from '../../styles/theme';
import { SittingStudentStudyingIllustration } from '../../components/Illustrations';

const { width } = Dimensions.get('window');

interface GetStartedScreenProps {
  onSelectRole: (role: 'STUDENT' | 'FACULTY', mode: 'SIGN_IN' | 'REGISTER') => void;
  onGetStarted?: () => void;
  onSignIn?: () => void;
}

export default function GetStartedScreen({ onSelectRole, onSignIn }: GetStartedScreenProps) {
  const handleStudentLogin = () => {
    if (onSelectRole) onSelectRole('STUDENT', 'SIGN_IN');
    else if (onSignIn) onSignIn();
  };

  const handleFacultyLogin = () => {
    if (onSelectRole) onSelectRole('FACULTY', 'SIGN_IN');
    else if (onSignIn) onSignIn();
  };

  const insets = useSafeAreaInsets();
  const safeTopPadding = Platform.OS === 'android'
    ? Math.max(insets.top, StatusBar.currentHeight || 0, 24) + 14
    : Math.max(insets.top, 16);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={[styles.content, { paddingTop: safeTopPadding, paddingBottom: Math.max(insets.bottom, 24) }]}>
        {/* Clean Top Brand Row */}
        <View style={styles.brandHeader}>
          <View style={styles.brandRow}>
            <View style={styles.brandBadge}>
              <Text style={styles.brandBadgeText}>AI</Text>
            </View>
            <Text style={styles.brandTitle}>LearnPath AI</Text>
          </View>
          <View style={styles.collegePill}>
            <Text style={styles.collegePillText}>Siddhartha Academy of Higher Education</Text>
          </View>
        </View>

        {/* Centerpiece: Animated Student Sitting & Surrounded by Books */}
        <View style={styles.heroCenter}>
          <SittingStudentStudyingIllustration width={Math.min(width * 0.82, 290)} height={225} />
          <Text style={styles.heroHeading}>Personalized Learning Hub</Text>
          <Text style={styles.heroSubheading}>
            Select your portal below to sign in or register
          </Text>
        </View>

        {/* Clean 2-Option Portal Launcher Below the Student */}
        <View style={styles.optionsContainer}>
          <TouchableOpacity
            style={styles.studentOptionBtn}
            onPress={handleStudentLogin}
            activeOpacity={0.85}
          >
            <View style={styles.optionIconCircleStudent}>
              <Text style={styles.optionIcon}>🎓</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.studentOptionTitle}>Student Login</Text>
              <Text style={styles.studentOptionSub}>Access courses, phases, quizzes &amp; AI tutor</Text>
            </View>
            <Text style={styles.studentOptionArrow}>→</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.facultyOptionBtn}
            onPress={handleFacultyLogin}
            activeOpacity={0.85}
          >
            <View style={styles.optionIconCircleFaculty}>
              <Text style={styles.optionIcon}>🏛️</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.facultyOptionTitle}>Faculty Login</Text>
              <Text style={styles.facultyOptionSub}>Department cohort analytics &amp; interventions</Text>
            </View>
            <Text style={styles.facultyOptionArrow}>→</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    justifyContent: 'space-between',
  },
  brandHeader: {
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  brandBadge: {
    backgroundColor: Colors.primaryDark,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 8,
  },
  brandBadgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 0.6,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  collegePill: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: Radii.full,
  },
  collegePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  heroCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  heroHeading: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginTop: 8,
  },
  heroSubheading: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  optionsContainer: {
    width: '100%',
    gap: 14,
  },
  studentOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 22,
    paddingVertical: 16,
    paddingHorizontal: 18,
    ...Shadows.elevated,
  },
  optionIconCircleStudent: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  optionIcon: {
    fontSize: 22,
  },
  studentOptionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  studentOptionSub: {
    fontSize: 12,
    color: '#DBEAFE',
    marginTop: 2,
  },
  studentOptionArrow: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  facultyOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    ...Shadows.medium,
  },
  optionIconCircleFaculty: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  facultyOptionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  facultyOptionSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  facultyOptionArrow: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.primaryDark,
    marginLeft: 8,
  },
});
