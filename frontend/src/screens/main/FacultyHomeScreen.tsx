import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Colors, Shadows, Radii, Typography, Spacing } from '../../styles/theme';
import { api } from '../../services/api';

interface FacultyHomeScreenProps {
  userData?: any;
  onNavigateTab: (tab: string, subTab?: string) => void;
}

export default function FacultyHomeScreen({ userData, onNavigateTab }: FacultyHomeScreenProps) {
  const rawName = userData?.name || userData?.username || userData?.email?.split('@')[0] || 'Professor';
  const facultyName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
  const facultyBranch = (userData?.branch || 'CSE').toUpperCase();

  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const data = await api.getFacultyOverview(facultyBranch);
        setOverview(data);
      } catch (err: any) {
        console.warn('Faculty home error:', err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [facultyBranch]);

  const slowCount = overview?.slowLearnersCount != null ? overview.slowLearnersCount : (overview?.studentsNeedingSupportCount || 0);
  const fastCount = overview?.fastLearnersCount != null ? overview.fastLearnersCount : 0;
  const consistentCount = overview?.consistentLearnersCount != null ? overview.consistentLearnersCount : 0;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        
        {/* Welcome Header Banner */}
        <View style={styles.headerCard}>
          <Text style={styles.headerSubtitle}>🏛️ Siddhartha Academy • VRSEC Faculty</Text>
          <Text style={styles.headerTitle}>Welcome, {facultyName} 👋</Text>
          <Text style={styles.headerDesc}>
            Department: <Text style={{ fontWeight: '800', color: '#FFFFFF' }}>{facultyBranch} Engineering</Text> • Exclusively monitoring verified <Text style={{ fontWeight: '800', color: '#93C5FD' }}>@{facultyBranch}</Text> (@vrsec.ac.in) learners.
          </Text>
        </View>

        {/* Real-time Department Cohort Overview */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.cardTitle}>📊 Verified {facultyBranch} Student Engagement</Text>
              <Text style={styles.cardSub}>
                Strict Department Isolation: Only students belonging to {facultyBranch} are shown.
              </Text>
            </View>
          </View>

          {loading ? (
            <ActivityIndicator color={Colors.primary} size="small" style={{ marginVertical: 20 }} />
          ) : (
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>{overview?.totalEligibleStudents || 0}</Text>
                <Text style={styles.statLabel}>Total {facultyBranch}</Text>
              </View>

              <View style={[styles.statBox, { borderColor: '#FECACA', backgroundColor: '#FFF5F5' }]}>
                <Text style={[styles.statNumber, { color: Colors.danger }]}>
                  {slowCount}
                </Text>
                <Text style={styles.statLabel}>⚠️ Slow Learners</Text>
              </View>

              <View style={[styles.statBox, { borderColor: '#A7F3D0', backgroundColor: '#F0FDF4' }]}>
                <Text style={[styles.statNumber, { color: '#059669' }]}>
                  {fastCount}
                </Text>
                <Text style={styles.statLabel}>⭐ Fast Learners</Text>
              </View>

              <View style={styles.statBox}>
                <Text style={styles.statNumber}>{consistentCount}</Text>
                <Text style={styles.statLabel}>📘 Consistent</Text>
              </View>
            </View>
          )}
        </View>

        {/* Faculty Command Center Shortcuts */}
        <View style={styles.actionSectionHeader}>
          <Text style={styles.actionSectionTitle}>⚡ Department Command Center</Text>
          <Text style={styles.actionSectionSub}>Direct one-click access to all advanced institutional monitoring engines</Text>
        </View>

        <View style={styles.actionGrid}>
          {/* Card 1: Student Cohort Progress Hub */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => onNavigateTab('Courses', 'STUDENTS')}
            activeOpacity={0.85}
          >
            <View style={styles.actionCardHeader}>
              <Text style={styles.actionIcon}>👥</Text>
              <View style={[styles.actionBadge, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}>
                <Text style={[styles.actionBadgeText, { color: '#1D4ED8' }]}>Active Cohort</Text>
              </View>
            </View>
            <Text style={styles.actionTitle}>Student Cohort Progress Hub</Text>
            <Text style={styles.actionDesc}>
              Filter Slow Learners, Fast Learners, Year/Sem cohorts, send direct instructor notes, and push remedial modules.
            </Text>
            <Text style={styles.actionLink}>Open Cohort Hub →</Text>
          </TouchableOpacity>

          {/* Card 2: Concept Difficulty Heatmap & AI Lecture Guidance */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => onNavigateTab('Courses', 'HEATMAP')}
            activeOpacity={0.85}
          >
            <View style={styles.actionCardHeader}>
              <Text style={styles.actionIcon}>🔥</Text>
              <View style={[styles.actionBadge, { backgroundColor: '#FFF7ED', borderColor: '#FED7AA' }]}>
                <Text style={[styles.actionBadgeText, { color: '#C2410C' }]}>AI Pedagogy</Text>
              </View>
            </View>
            <Text style={styles.actionTitle}>Curriculum Concept Heatmap</Text>
            <Text style={styles.actionDesc}>
              Cohort retention % across syllabus units, tomorrow's lecture focus suggestions, and 1-click remedial push.
            </Text>
            <Text style={styles.actionLink}>View Concept Heatmap →</Text>
          </TouchableOpacity>

          {/* Card 3: At-Risk Early Warning System */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => onNavigateTab('Courses', 'EARLY_WARNING')}
            activeOpacity={0.85}
          >
            <View style={styles.actionCardHeader}>
              <Text style={styles.actionIcon}>⚠️</Text>
              <View style={[styles.actionBadge, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
                <Text style={[styles.actionBadgeText, { color: '#DC2626' }]}>EWS Alert</Text>
              </View>
            </View>
            <Text style={styles.actionTitle}>At-Risk Early Warning System</Text>
            <Text style={styles.actionDesc}>
              Predictive risk scoring R_risk, fail-probability alerts, risk factor badges, and instant proactive interventions.
            </Text>
            <Text style={styles.actionLink}>Launch Early Warning →</Text>
          </TouchableOpacity>

          {/* Card 4: AI Assessment Studio */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => onNavigateTab('Courses', 'ASSESSMENT')}
            activeOpacity={0.85}
          >
            <View style={styles.actionCardHeader}>
              <Text style={styles.actionIcon}>📝</Text>
              <View style={[styles.actionBadge, { backgroundColor: '#F5F3FF', borderColor: '#DDD6FE' }]}>
                <Text style={[styles.actionBadgeText, { color: '#7C3AED' }]}>Bloom's L1-L5</Text>
              </View>
            </View>
            <Text style={styles.actionTitle}>AI Assessment Studio</Text>
            <Text style={styles.actionDesc}>
              Generate, edit, and broadcast custom departmental quizzes with tiered cognitive Bloom's taxonomy tags.
            </Text>
            <Text style={styles.actionLink}>Open Quiz Studio →</Text>
          </TouchableOpacity>

          {/* Card 5: NBA / NAAC OBE Attainment Matrix */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => onNavigateTab('Courses', 'OBE_MATRIX')}
            activeOpacity={0.85}
          >
            <View style={styles.actionCardHeader}>
              <Text style={styles.actionIcon}>🎯</Text>
              <View style={[styles.actionBadge, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}>
                <Text style={[styles.actionBadgeText, { color: '#047857' }]}>NBA / NAAC</Text>
              </View>
            </View>
            <Text style={styles.actionTitle}>Outcome-Based Education (OBE) Matrix</Text>
            <Text style={styles.actionDesc}>
              Real-time CO1-CO5 attainment percentages, PO1-PO12 mapping, and Level 1/2/3 accreditation compliance.
            </Text>
            <Text style={styles.actionLink}>Inspect OBE Matrix →</Text>
          </TouchableOpacity>

          {/* Card 6: Faculty AI Institutional Advisor */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => onNavigateTab('Chat')}
            activeOpacity={0.85}
          >
            <View style={styles.actionCardHeader}>
              <Text style={styles.actionIcon}>🤖</Text>
              <View style={[styles.actionBadge, { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' }]}>
                <Text style={[styles.actionBadgeText, { color: '#475569' }]}>AI Advisor</Text>
              </View>
            </View>
            <Text style={styles.actionTitle}>Faculty AI Advisor</Text>
            <Text style={styles.actionDesc}>
              Ask real-time analytical questions about {facultyBranch} student performance trends, pass rates, and syllabus pacing.
            </Text>
            <Text style={styles.actionLink}>Launch AI Advisor →</Text>
          </TouchableOpacity>
        </View>

        {/* Instructions Card */}
        <View style={styles.instructionsCard}>
          <Text style={styles.instructTitle}>💡 Faculty Department Guidelines</Text>
          <Text style={styles.instructText}>
            • <Text style={{ fontWeight: '800', color: Colors.primaryDark }}>Student Progress Hub:</Text> Open the Courses tab to access the multi-parameter filter (Slow Learners, Fast Learners, Year-wise, Semester-wise).{'\n'}
            • <Text style={{ fontWeight: '800', color: Colors.primaryDark }}>Department Privacy:</Text> Faculty members only see students from their own registered department ({facultyBranch}).{'\n'}
            • <Text style={{ fontWeight: '800', color: Colors.primaryDark }}>Automated Remediation:</Text> Students scoring &lt;= 60% or with CGPA &lt; 6.5 are highlighted as Slow Learners so faculty can assign remedial modules directly.
          </Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.section,
  },
  headerCard: {
    backgroundColor: Colors.primaryDark,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    ...Shadows.small,
  },
  headerSubtitle: {
    fontSize: Typography.badge.fontSize,
    color: '#93C5FD',
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: Typography.h2.fontSize,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerDesc: {
    fontSize: Typography.caption.fontSize,
    color: '#CBD5E1',
    lineHeight: 16,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.small,
  },
  cardHeaderRow: {
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: Typography.h3.fontSize,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  cardSub: {
    fontSize: Typography.caption.fontSize,
    color: Colors.textSecondary,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surfaceMuted,
    padding: 8,
    borderRadius: Radii.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statNumber: {
    fontSize: Typography.h3.fontSize,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  actionSectionHeader: {
    marginBottom: Spacing.sm,
    marginTop: Spacing.xs,
  },
  actionSectionTitle: {
    fontSize: Typography.body.fontSize,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  actionSectionSub: {
    fontSize: Typography.caption.fontSize,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  actionGrid: {
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  actionCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.small,
  },
  actionCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  actionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  actionBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  actionIcon: {
    fontSize: 22,
  },
  actionTitle: {
    fontSize: Typography.body.fontSize,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  actionDesc: {
    fontSize: Typography.caption.fontSize,
    color: Colors.textSecondary,
    marginBottom: 6,
    lineHeight: 15,
  },
  actionLink: {
    fontSize: Typography.caption.fontSize,
    fontWeight: '700',
    color: Colors.primary,
  },
  instructionsCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  instructTitle: {
    fontSize: Typography.caption.fontSize,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 6,
  },
  instructText: {
    fontSize: Typography.caption.fontSize,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
});
