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
          <Text style={styles.headerSubtitle}>SIDDHARTHA ACADEMY OF HIGHER EDUCATION • {facultyBranch} DEPARTMENT</Text>
          <Text style={styles.headerTitle}>Welcome, {facultyName} 👋</Text>
          <Text style={styles.headerDesc}>
            Monitoring verified {facultyBranch} (@vrsec.ac.in) student cohorts.
          </Text>
        </View>

        {/* Real-time Department Cohort Overview */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>📊 {facultyBranch} Cohort Summary</Text>
          </View>

          {loading ? (
            <ActivityIndicator color={Colors.primary} size="small" style={{ marginVertical: 16 }} />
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
                <Text style={styles.statLabel}>Slow Learners</Text>
              </View>

              <View style={[styles.statBox, { borderColor: '#A7F3D0', backgroundColor: '#F0FDF4' }]}>
                <Text style={[styles.statNumber, { color: '#059669' }]}>
                  {fastCount}
                </Text>
                <Text style={styles.statLabel}>Fast Learners</Text>
              </View>

              <View style={styles.statBox}>
                <Text style={styles.statNumber}>{consistentCount}</Text>
                <Text style={styles.statLabel}>Consistent</Text>
              </View>
            </View>
          )}
        </View>

        {/* Faculty Command Center Shortcuts */}
        <View style={styles.actionSectionHeader}>
          <Text style={styles.actionSectionTitle}>Department Command Center</Text>
          <Text style={styles.actionSectionSub}>Tap any workspace below to open</Text>
        </View>

        <View style={styles.actionGrid}>
          {[
            {
              tab: 'Courses',
              subTab: 'STUDENTS',
              icon: '👥',
              title: 'Student Cohort Progress Hub',
              desc: 'Search cohort & tap View Details per student',
            },
            {
              tab: 'Courses',
              subTab: 'HEATMAP',
              icon: '🔥',
              title: 'Curriculum Concept Heatmap',
              desc: 'Unit retention & lecture focus topics',
            },
            {
              tab: 'Courses',
              subTab: 'EARLY_WARNING',
              icon: '⚠️',
              title: 'At-Risk Early Warning System',
              desc: 'Identify at-risk learners & send boosters',
            },
            {
              tab: 'Courses',
              subTab: 'ASSESSMENT',
              icon: '📝',
              title: 'AI Assessment Studio',
              desc: 'Create & publish custom department quizzes',
            },
            {
              tab: 'Courses',
              subTab: 'OBE_MATRIX',
              icon: '🎯',
              title: 'Outcome-Based Education (OBE) Matrix',
              desc: 'CO1-CO5 attainment & NBA/NAAC metrics',
            },
            {
              tab: 'Chat',
              subTab: undefined,
              icon: '🤖',
              title: 'Faculty AI Advisor',
              desc: `Ask cohort performance questions for ${facultyBranch}`,
            },
          ].map((item) => (
            <TouchableOpacity
              key={item.title}
              style={styles.compactMenuCard}
              onPress={() => onNavigateTab(item.tab, item.subTab)}
              activeOpacity={0.82}
            >
              <View style={styles.compactMenuIconBox}>
                <Text style={styles.actionIcon}>{item.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.actionTitle}>{item.title}</Text>
                <Text style={styles.compactMenuDesc} numberOfLines={1}>
                  {item.desc}
                </Text>
              </View>
              <Text style={styles.compactMenuArrow}>›</Text>
            </TouchableOpacity>
          ))}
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
    gap: 8,
    marginBottom: Spacing.md,
  },
  compactMenuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.small,
  },
  compactMenuIconBox: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  compactMenuDesc: {
    fontSize: Typography.caption.fontSize,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  compactMenuArrow: {
    fontSize: 22,
    fontWeight: '600',
    color: '#94A3B8',
    marginLeft: 8,
  },
  actionIcon: {
    fontSize: 20,
  },
  actionTitle: {
    fontSize: Typography.body.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
});
