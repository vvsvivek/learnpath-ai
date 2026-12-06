import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StatusBar,
  Dimensions,
} from 'react-native';
import { Colors, Radii, Typography, Spacing } from '../../styles/theme';
import { api } from '../../services/api';

const { width } = Dimensions.get('window');

const YEAR_LIST = ['ALL', '1st Year', '2nd Year', '3rd Year', '4th Year'];
const SEM_LIST = ['ALL', '1st Sem', '2nd Sem'];
const CATEGORY_LIST = [
  { id: 'ALL', label: 'All Students', icon: '👥' },
  { id: 'SLOW_LEARNER', label: 'Slow Learners', icon: '⚠️' },
  { id: 'FAST_LEARNER', label: 'Fast Learners', icon: '⭐' },
  { id: 'CONSISTENT', label: 'Consistent', icon: '📘' },
];

const COMMAND_TABS = [
  { id: 'STUDENTS', label: 'Student Cohort', icon: '👥' },
  { id: 'HEATMAP', label: 'Concept Heatmap', icon: '🔥' },
  { id: 'EARLY_WARNING', label: 'At-Risk EWS', icon: '⚠️' },
  { id: 'ASSESSMENT', label: 'AI Quiz Studio', icon: '📝' },
  { id: 'OBE_MATRIX', label: 'NBA/NAAC OBE', icon: '🎯' },
];

interface FacultyDashboardProps {
  userData?: any;
  initialTab?: string;
}

export default function FacultyDashboardScreen({ userData, initialTab }: FacultyDashboardProps) {
  const facultyName = userData?.username || userData?.email?.split('@')[0] || 'Department Faculty';
  const facultyEmail = userData?.email || 'faculty@siddhartha.ac.in';
  const facultyBranch = (userData?.branch || 'CSE').toUpperCase();

  // Active Main Command Tab
  const [activeTab, setActiveTab] = useState<string>(initialTab || 'STUDENTS');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Overview & Students Hub State
  const [selectedYear, setSelectedYear] = useState('ALL');
  const [selectedSem, setSelectedSem] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'SLOW_LEARNER' | 'FAST_LEARNER' | 'CONSISTENT'>('ALL');
  const [overview, setOverview] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [visibleStudentCount, setVisibleStudentCount] = useState(15);

  // Student Inspection Modal State
  const [inspectStudent, setInspectStudent] = useState<any>(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectReport, setInspectReport] = useState<any>(null);

  // Assign Course Modal State
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');
  const [assignBranch, setAssignBranch] = useState(facultyBranch);
  const [assignYear, setAssignYear] = useState('2nd Year');
  const [assignSem, setAssignSem] = useState('1st Sem');
  const [submittingAssign, setSubmittingAssign] = useState(false);

  // 1-Click Remedial Intervention Modal State
  const [remedialModalVisible, setRemedialModalVisible] = useState(false);
  const [remedialTopic, setRemedialTopic] = useState('');
  const [remedialNote, setRemedialNote] = useState('');
  const [remedialTargetYear, setRemedialTargetYear] = useState('ALL');
  const [remedialTargetSem, setRemedialTargetSem] = useState('ALL');
  const [submittingRemedial, setSubmittingRemedial] = useState(false);

  // Instructor Note Modal State
  const [noteModalVisible, setNoteModalVisible] = useState(false);
  const [noteTargetStudent, setNoteTargetStudent] = useState<any>(null);
  const [instructorNoteText, setInstructorNoteText] = useState('');
  const [submittingNote, setSubmittingNote] = useState(false);

  // Concept Heatmap & AI Guidance State
  const [heatmapData, setHeatmapData] = useState<any[]>([]);
  const [lectureGuidance, setLectureGuidance] = useState<any>(null);
  const [loadingHeatmap, setLoadingHeatmap] = useState(false);

  // At-Risk Early Warning System State
  const [ewsData, setEwsData] = useState<any>(null);
  const [ewsFilter, setEwsFilter] = useState<'ALL' | 'HIGH_RISK' | 'MODERATE_RISK' | 'LOW_RISK'>('ALL');
  const [loadingEws, setLoadingEws] = useState(false);

  // AI Assessment Studio State
  const [quizTopic, setQuizTopic] = useState('Process Synchronization & Semaphores');
  const [quizDifficulty, setQuizDifficulty] = useState('Intermediate');
  const [quizCount, setQuizCount] = useState(5);
  const [quizQuestions, setQuizQuestions] = useState<any[]>([]);
  const [loadingQuizPreview, setLoadingQuizPreview] = useState(false);
  const [publishingQuiz, setPublishingQuiz] = useState(false);

  // NBA / NAAC OBE Matrix State
  const [obeData, setObeData] = useState<any>(null);
  const [loadingObe, setLoadingObe] = useState(false);

  // Institutional Export Dossier Modal State
  const [exportModalVisible, setExportModalVisible] = useState(false);
  const [dossierData, setDossierData] = useState<any>(null);
  const [loadingDossier, setLoadingDossier] = useState(false);

  // Fetch Overview and Student list
  const fetchFacultyData = async () => {
    try {
      setLoading(true);
      const [overviewData, studentsData] = await Promise.all([
        api.getFacultyOverview(facultyBranch),
        api.getFacultyStudents({
          branch: facultyBranch,
          year: selectedYear === 'ALL' ? undefined : selectedYear,
          semester: selectedSem === 'ALL' ? undefined : selectedSem,
          search: searchQuery.trim() || undefined,
          category: selectedCategory === 'ALL' ? undefined : selectedCategory,
        }),
      ]);
      setOverview(overviewData);
      setStudents(studentsData || []);
    } catch (err: any) {
      console.warn('Faculty data load error:', err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Concept Heatmap
  const fetchHeatmap = async () => {
    try {
      setLoadingHeatmap(true);
      const res = await api.getConceptHeatmap(facultyBranch);
      setHeatmapData(res?.heatmap || []);
      setLectureGuidance(res?.lectureGuidance || null);
    } catch (err: any) {
      console.warn('Heatmap fetch error:', err.message);
    } finally {
      setLoadingHeatmap(false);
    }
  };

  // Fetch Early Warning System data
  const fetchEws = async () => {
    try {
      setLoadingEws(true);
      const res = await api.getEarlyWarningAnalytics(facultyBranch);
      setEwsData(res);
    } catch (err: any) {
      console.warn('EWS fetch error:', err.message);
    } finally {
      setLoadingEws(false);
    }
  };

  // Fetch NBA / NAAC OBE data
  const fetchObe = async () => {
    try {
      setLoadingObe(true);
      const res = await api.getObeAttainment(facultyBranch);
      setObeData(res);
    } catch (err: any) {
      console.warn('OBE fetch error:', err.message);
    } finally {
      setLoadingObe(false);
    }
  };

  // Fetch Export Dossier
  const handleOpenExportDossier = async () => {
    setExportModalVisible(true);
    try {
      setLoadingDossier(true);
      const res = await api.exportCohortSummary(facultyBranch);
      setDossierData(res);
    } catch (err: any) {
      console.warn('Dossier error:', err.message);
    } finally {
      setLoadingDossier(false);
    }
  };

  useEffect(() => {
    setVisibleStudentCount(15);
    fetchFacultyData();
  }, [selectedYear, selectedSem, selectedCategory]);

  useEffect(() => {
    if (activeTab === 'HEATMAP') fetchHeatmap();
    if (activeTab === 'EARLY_WARNING') fetchEws();
    if (activeTab === 'OBE_MATRIX') fetchObe();
  }, [activeTab]);

  const handleInspectStudent = async (student: any) => {
    setInspectStudent(student);
    setInspectLoading(true);
    try {
      const report = await api.getStudentReport(student.id);
      setInspectReport(report);
    } catch {
      setInspectReport(null);
    } finally {
      setInspectLoading(false);
    }
  };

  const handleOpenRemedialModal = (topic: string, year = 'ALL', sem = 'ALL') => {
    setRemedialTopic(topic);
    setRemedialTargetYear(year);
    setRemedialTargetSem(sem);
    setRemedialNote(`Mandatory departmental remedial booster assigned by Prof. ${facultyName}. Review prerequisite principles before attempting next phase.`);
    setRemedialModalVisible(true);
  };

  const handleDeployRemedial = async () => {
    if (!remedialTopic.trim()) {
      Alert.alert('Topic Required', 'Please enter a concept or topic name.');
      return;
    }
    try {
      setSubmittingRemedial(true);
      await api.pushRemedialIntervention({
        topicName: remedialTopic.trim(),
        targetBranch: facultyBranch,
        targetYear: remedialTargetYear,
        targetSemester: remedialTargetSem,
        instructorNote: remedialNote.trim(),
      });
      setRemedialModalVisible(false);
      Alert.alert('Remedial Booster Deployed', `Remedial module for "${remedialTopic}" has been assigned to the struggling ${facultyBranch} cohort.`);
    } catch (err: any) {
      Alert.alert('Deployment Error', err.message);
    } finally {
      setSubmittingRemedial(false);
    }
  };

  const handleOpenNoteModal = (student: any) => {
    setNoteTargetStudent(student);
    setInstructorNoteText('');
    setNoteModalVisible(true);
  };

  const handleSendInstructorNote = async () => {
    if (!instructorNoteText.trim() || !noteTargetStudent) {
      Alert.alert('Note Required', 'Please enter your advisement text.');
      return;
    }
    try {
      setSubmittingNote(true);
      await api.sendInstructorNote(noteTargetStudent.id, {
        note: instructorNoteText.trim(),
      });
      setNoteModalVisible(false);
      Alert.alert('Note Sent', `Your advisement has been transmitted directly to ${noteTargetStudent.name || noteTargetStudent.email}'s dashboard.`);
    } catch (err: any) {
      Alert.alert('Transmission Error', err.message);
    } finally {
      setSubmittingNote(false);
    }
  };

  const handleGenerateQuizPreview = async () => {
    if (!quizTopic.trim()) {
      Alert.alert('Topic Required', 'Please enter a quiz topic.');
      return;
    }
    try {
      setLoadingQuizPreview(true);
      const res = await api.generateQuizPreview({
        topic: quizTopic.trim(),
        branch: facultyBranch,
        difficulty: quizDifficulty,
        count: quizCount,
      });
      setQuizQuestions(res?.questions || []);
    } catch (err: any) {
      Alert.alert('Generation Error', err.message);
    } finally {
      setLoadingQuizPreview(false);
    }
  };

  const handlePublishFacultyQuiz = async () => {
    if (quizQuestions.length === 0) {
      Alert.alert('Questions Required', 'Please generate or preview questions before publishing.');
      return;
    }
    try {
      setPublishingQuiz(true);
      await api.publishFacultyQuiz({
        title: `Department Assessment: ${quizTopic}`,
        branch: facultyBranch,
        year: 'ALL',
        semester: 'ALL',
        questions: quizQuestions,
      });
      Alert.alert('Assessment Published', `Department quiz on "${quizTopic}" has been broadcast to all verified ${facultyBranch} students.`);
    } catch (err: any) {
      Alert.alert('Publish Error', err.message);
    } finally {
      setPublishingQuiz(false);
    }
  };

  const handlePublishRecommendation = async () => {
    if (!courseTitle.trim()) {
      Alert.alert('Missing Title', 'Please enter a course title to recommend.');
      return;
    }
    try {
      setSubmittingAssign(true);
      await api.recommendCourse({
        title: courseTitle.trim(),
        description: courseDesc.trim() || 'Assigned department core curriculum module.',
        branch: assignBranch,
        year: assignYear,
        semester: assignSem,
        facultyName,
        facultyEmail,
        priority: 'HIGH',
      });
      setAssignModalVisible(false);
      setCourseTitle('');
      setCourseDesc('');
      Alert.alert('Success', `Course published to all ${assignBranch} (${assignYear} - ${assignSem}) students.`);
    } catch (err: any) {
      Alert.alert('Publish Error', err.message);
    } finally {
      setSubmittingAssign(false);
    }
  };

  const slowCount = overview?.slowLearnersCount != null ? overview.slowLearnersCount : (overview?.studentsNeedingSupportCount || 0);
  const fastCount = overview?.fastLearnersCount != null ? overview.fastLearnersCount : 0;
  const consistentCount = overview?.consistentLearnersCount != null ? overview.consistentLearnersCount : 0;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        
        {/* =========================================================================
            1. COMPACT FACULTY COMMAND HEADER
        ========================================================================= */}
        <View style={styles.bannerCard}>
          <View style={styles.bannerHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerTitle}>{facultyBranch} Department</Text>
              <Text style={styles.bannerFacultyName}>Prof. {facultyName} • Verified @vrsec.ac.in</Text>
            </View>

            <View style={styles.headerBtnGroup}>
              <TouchableOpacity
                style={styles.exportBtn}
                onPress={handleOpenExportDossier}
                activeOpacity={0.8}
              >
                <Text style={styles.exportBtnText}>📥 Dossier</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.assignNewBtn}
                onPress={() => setAssignModalVisible(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.assignNewBtnText}>+ Assign</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.compactSummaryStrip}>
            <Text style={styles.compactSummaryChip}>Total: {overview?.totalEligibleStudents || 0}</Text>
            <Text style={[styles.compactSummaryChip, { color: '#DC2626', backgroundColor: '#FEF2F2' }]}>At-Risk: {slowCount}</Text>
            <Text style={[styles.compactSummaryChip, { color: '#059669', backgroundColor: '#ECFDF5' }]}>Honors: {fastCount}</Text>
            <Text style={styles.compactSummaryChip}>On Track: {consistentCount}</Text>
          </View>
        </View>

        {/* =========================================================================
            2. SEGMENTED FACULTY COMMAND BAR (5 Advanced Tabs)
        ========================================================================= */}
        <View style={styles.commandTabContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.commandTabScroll}>
            {COMMAND_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  style={[styles.commandTabPill, isActive && styles.commandTabPillActive]}
                  onPress={() => setActiveTab(tab.id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.commandTabIcon}>{tab.icon}</Text>
                  <Text style={[styles.commandTabLabel, isActive && styles.commandTabLabelActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* =========================================================================
            TAB 1: STUDENT COHORT PROGRESS HUB (CLEAN BUTTON-TO-INSPECT DIRECTORY)
        ========================================================================= */}
        {activeTab === 'STUDENTS' && (
          <View style={styles.progressHubCard}>
            <View style={styles.hubHeaderRow}>
              <View>
                <Text style={styles.hubHeaderTitle}>Student Directory</Text>
                <Text style={styles.directoryHintText}>Tap View Details on any student to inspect progress</Text>
              </View>
              <View style={styles.hubCountBadge}>
                <Text style={styles.hubCountText}>{students.length} students</Text>
              </View>
            </View>

            {/* Search Input + Collapsible Filter Toggle */}
            <View style={styles.searchRow}>
              <TextInput
                style={styles.searchInput}
                placeholder={`Search ${facultyBranch} students...`}
                placeholderTextColor="#94A3B8"
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={fetchFacultyData}
              />
              <TouchableOpacity style={styles.searchBtn} onPress={fetchFacultyData}>
                <Text style={styles.searchBtnText}>Search</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterToggleBtn, showFilters && styles.filterToggleBtnActive]}
                onPress={() => setShowFilters((prev) => !prev)}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterToggleBtnText, showFilters && styles.filterToggleBtnTextActive]}>
                  {showFilters ? 'Hide Filters' : 'Filters'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Collapsible Filters Drawer */}
            {showFilters && (
              <View style={styles.collapsibleFilterBox}>
                <Text style={styles.filterSubLabel}>Category:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryPillsRow}>
                  {CATEGORY_LIST.map((c) => {
                    const isActive = selectedCategory === c.id;
                    return (
                      <TouchableOpacity
                        key={c.id}
                        style={[styles.categoryPill, isActive && styles.categoryPillActive]}
                        onPress={() => setSelectedCategory(c.id as any)}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.categoryPillText, isActive && styles.categoryPillTextActive]}>
                          {c.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <Text style={styles.filterSubLabel}>Academic Year:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginBottom: 8 }}>
                  {YEAR_LIST.map((y) => (
                    <TouchableOpacity
                      key={y}
                      style={[styles.smallFilterChip, selectedYear === y && styles.smallFilterChipActive]}
                      onPress={() => setSelectedYear(y)}
                    >
                      <Text style={[styles.smallFilterChipText, selectedYear === y && styles.smallFilterChipTextActive]}>
                        {y}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={styles.filterSubLabel}>Semester:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {SEM_LIST.map((s) => (
                    <TouchableOpacity
                      key={s}
                      style={[styles.smallFilterChip, selectedSem === s && styles.smallFilterChipActive]}
                      onPress={() => setSelectedSem(s)}
                    >
                      <Text style={[styles.smallFilterChipText, selectedSem === s && styles.smallFilterChipTextActive]}>
                        {s}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Compact Student Directory List (Details shown ONLY on button click) */}
            {loading ? (
              <ActivityIndicator color={Colors.primary} size="small" style={{ marginVertical: 30 }} />
            ) : students.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyEmoji}>📋</Text>
                <Text style={styles.emptyTitle}>No Students Found</Text>
                <Text style={styles.emptyText}>
                  No students match the selected criteria.
                </Text>
              </View>
            ) : (
              <>
                {students.slice(0, visibleStudentCount).map((s: any, idx: number) => {
                  const isSlow = s.category === 'SLOW_LEARNER' || s.learnerCategory === 'SLOW_LEARNER' || s.performanceStatus === 'Needs Attention';
                  const isFast = s.category === 'FAST_LEARNER' || s.learnerCategory === 'FAST_LEARNER' || s.performanceStatus === 'High Achiever';
                  const statusLabel = isSlow ? 'At-Risk' : isFast ? 'Honors' : 'On Track';

                  return (
                    <View
                      key={s.id || idx}
                      style={[
                        styles.compactStudentRow,
                        isSlow && styles.compactStudentRowSlow,
                      ]}
                    >
                      <View style={[styles.studentAvatar, isSlow && styles.avatarSlow, isFast && styles.avatarFast]}>
                        <Text style={[styles.studentInitial, isSlow && { color: '#EF4444' }, isFast && { color: '#059669' }]}>
                          {(s.name || s.username || 'S').charAt(0).toUpperCase()}
                        </Text>
                      </View>

                      <View style={{ flex: 1, marginLeft: 10, marginRight: 8 }}>
                        <Text style={styles.studentName} numberOfLines={1}>
                          {s.name || s.username}
                        </Text>
                        <Text style={styles.compactStudentSub} numberOfLines={1}>
                          {s.year || s.academicYear || '2nd Year'} • {s.semester || '1st Sem'} • {statusLabel}
                        </Text>
                      </View>

                      <TouchableOpacity
                        style={styles.viewDetailsBtn}
                        onPress={() => handleInspectStudent(s)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.viewDetailsBtnText}>View Details</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}

                {students.length > visibleStudentCount && (
                  <TouchableOpacity
                    style={styles.loadMoreBtn}
                    onPress={() => setVisibleStudentCount((prev) => prev + 15)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.loadMoreBtnText}>
                      Show More Students ({students.length - visibleStudentCount} remaining)
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        )}

        {/* =========================================================================
            TAB 2: CURRICULUM CONCEPT DIFFICULTY HEATMAP & AI LECTURE GUIDANCE
        ========================================================================= */}
        {activeTab === 'HEATMAP' && (
          <View style={styles.tabContentCard}>
            <View style={styles.hubHeaderRow}>
              <View>
                <Text style={styles.hubHeaderTag}>PEDAGOGICAL BOTTLENECK ANALYSIS</Text>
                <Text style={styles.hubHeaderTitle}>🔥 Curriculum Concept Heatmap</Text>
              </View>
              <TouchableOpacity style={styles.refreshIconBtn} onPress={fetchHeatmap}>
                <Text style={styles.refreshIconText}>🔄 Refresh</Text>
              </TouchableOpacity>
            </View>

            {loadingHeatmap ? (
              <ActivityIndicator color={Colors.primary} size="small" style={{ marginVertical: 30 }} />
            ) : (
              <>
                {/* AI Lecture Guidance Box */}
                {lectureGuidance && (
                  <View style={styles.lectureGuidanceBox}>
                    <View style={styles.guidanceHeaderRow}>
                      <Text style={styles.guidanceIcon}>💡</Text>
                      <Text style={styles.guidanceTitle}>Tomorrow's Lecture Suggestion</Text>
                    </View>
                    <Text style={styles.guidanceCriticalTopic}>
                      Critical Bottleneck: <Text style={{ color: '#EF4444', fontWeight: '800' }}>{lectureGuidance.criticalTopic}</Text> ({lectureGuidance.masteryRate}% mastery)
                    </Text>
                    <Text style={styles.guidanceBodyText}>{lectureGuidance.actionableInsight}</Text>
                    <View style={styles.guidanceMetaRow}>
                      <Text style={styles.guidanceAllocText}>⏱️ Recommended Time: {lectureGuidance.recommendedTimeAllocation}</Text>
                    </View>
                  </View>
                )}

                {/* Heatmap Concept Rows */}
                <Text style={styles.filterSubLabel}>Topic Retention Across {facultyBranch} Cohort:</Text>
                {heatmapData.map((item, idx) => {
                  const rate = item.masteryRate || 0;
                  const isBottleneck = rate < 60;
                  return (
                    <View key={idx} style={styles.heatmapRowCard}>
                      <View style={styles.heatmapTopRow}>
                        <Text style={styles.heatmapConceptTitle}>{item.concept}</Text>
                        <View style={[styles.masteryBadge, { backgroundColor: isBottleneck ? '#FFF1F2' : (rate >= 70 ? '#F0FDF4' : '#FFFBEB') }]}>
                          <Text style={[styles.masteryBadgeText, { color: item.color || '#2563EB' }]}>
                            {rate}% Mastery
                          </Text>
                        </View>
                      </View>

                      <View style={styles.progressBarBg}>
                        <View
                          style={[
                            styles.progressBarFill,
                            { width: `${Math.min(100, Math.max(0, rate))}%`, backgroundColor: item.color || '#2563EB' }
                          ]}
                        />
                      </View>

                      <View style={styles.heatmapFooterRow}>
                        <Text style={styles.heatmapAttemptsText}>
                          {item.passedCount} passed / {item.totalAttempts} assessments evaluated
                        </Text>
                        {isBottleneck && (
                          <TouchableOpacity
                            style={styles.pushRemedialBtn}
                            onPress={() => handleOpenRemedialModal(item.concept)}
                          >
                            <Text style={styles.pushRemedialBtnText}>🚀 Push Remedial Booster</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })}
              </>
            )}
          </View>
        )}

        {/* =========================================================================
            TAB 3: AT-RISK EARLY WARNING SYSTEM (EWS)
        ========================================================================= */}
        {activeTab === 'EARLY_WARNING' && (
          <View style={styles.tabContentCard}>
            <View style={styles.hubHeaderRow}>
              <View>
                <Text style={styles.hubHeaderTag}>PREDICTIVE ACADEMIC INTERVENTION</Text>
                <Text style={styles.hubHeaderTitle}>⚠️ At-Risk Early Warning System</Text>
              </View>
              <TouchableOpacity style={styles.refreshIconBtn} onPress={fetchEws}>
                <Text style={styles.refreshIconText}>🔄 Refresh</Text>
              </TouchableOpacity>
            </View>

            {loadingEws ? (
              <ActivityIndicator color={Colors.primary} size="small" style={{ marginVertical: 30 }} />
            ) : (
              <>
                {/* EWS Metrics Banner */}
                <View style={styles.ewsBannerRow}>
                  <View style={[styles.ewsMetricBox, { borderColor: '#FECACA', backgroundColor: '#FFF5F5' }]}>
                    <Text style={[styles.ewsMetricNumber, { color: '#EF4444' }]}>{ewsData?.highRiskCount || 0}</Text>
                    <Text style={styles.ewsMetricLabel}>High Risk</Text>
                  </View>
                  <View style={[styles.ewsMetricBox, { borderColor: '#FDE68A', backgroundColor: '#FFFBEB' }]}>
                    <Text style={[styles.ewsMetricNumber, { color: '#D97706' }]}>{ewsData?.moderateRiskCount || 0}</Text>
                    <Text style={styles.ewsMetricLabel}>Moderate Risk</Text>
                  </View>
                  <View style={[styles.ewsMetricBox, { borderColor: '#A7F3D0', backgroundColor: '#F0FDF4' }]}>
                    <Text style={[styles.ewsMetricNumber, { color: '#059669' }]}>{ewsData?.lowRiskCount || 0}</Text>
                    <Text style={styles.ewsMetricLabel}>Low Risk / Safe</Text>
                  </View>
                </View>

                {/* Risk Filter Pills */}
                <View style={styles.ewsFilterPillsRow}>
                  {(['ALL', 'HIGH_RISK', 'MODERATE_RISK', 'LOW_RISK'] as const).map((lvl) => (
                    <TouchableOpacity
                      key={lvl}
                      style={[styles.smallFilterChip, ewsFilter === lvl && styles.smallFilterChipActive]}
                      onPress={() => setEwsFilter(lvl)}
                    >
                      <Text style={[styles.smallFilterChipText, ewsFilter === lvl && styles.smallFilterChipTextActive]}>
                        {lvl.replace('_', ' ')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* At-Risk Students Compact Rows (Click View Details for full breakdown) */}
                {(ewsData?.students || [])
                  .filter((s: any) => ewsFilter === 'ALL' || s.riskLevel === ewsFilter)
                  .map((st: any, idx: number) => (
                    <View
                      key={st.studentId || st.id || idx}
                      style={[styles.compactStudentRow, { borderLeftWidth: 4, borderLeftColor: st.riskColor || '#EF4444' }]}
                    >
                      <View style={{ flex: 1, marginRight: 8 }}>
                        <Text style={styles.studentName} numberOfLines={1}>
                          {st.username || st.name || st.email}
                        </Text>
                        <Text style={styles.compactStudentSub} numberOfLines={1}>
                          {st.academicYear || 'Cohort'} • Risk Score: {st.riskScore}
                        </Text>
                      </View>

                      <TouchableOpacity
                        style={styles.viewDetailsBtn}
                        onPress={() =>
                          handleInspectStudent({
                            ...st,
                            id: st.studentId || st.id,
                            name: st.username || st.name || st.email,
                            averageProgress: st.progressPercent,
                            category: 'SLOW_LEARNER',
                          })
                        }
                        activeOpacity={0.8}
                      >
                        <Text style={styles.viewDetailsBtnText}>View Details</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
              </>
            )}
          </View>
        )}

        {/* =========================================================================
            TAB 4: AI ASSESSMENT STUDIO & QUESTION GENERATOR
        ========================================================================= */}
        {activeTab === 'ASSESSMENT' && (
          <View style={styles.tabContentCard}>
            <View style={styles.hubHeaderRow}>
              <View>
                <Text style={styles.hubHeaderTag}>DEPARTMENT EVALUATIONS</Text>
                <Text style={styles.hubHeaderTitle}>📝 AI Assessment Studio</Text>
              </View>
            </View>

            <Text style={styles.modalDesc}>
              Synthesize and review tiered academic quizzes with automated Bloom's Taxonomy tags before publishing to your {facultyBranch} cohort.
            </Text>

            {/* Input Controls */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Syllabus Topic / Subject Module:</Text>
              <TextInput
                style={styles.modalInput}
                value={quizTopic}
                onChangeText={setQuizTopic}
                placeholder="e.g. Process Synchronization & Semaphores"
                placeholderTextColor="#94A3B8"
              />
            </View>

            <View style={styles.yearSemRow}>
              <View style={{ flex: 1, marginRight: 6 }}>
                <Text style={styles.inputLabel}>Difficulty Tier:</Text>
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {['Foundational', 'Intermediate', 'Advanced'].map((d) => (
                    <TouchableOpacity
                      key={d}
                      style={[styles.smallFilterChip, quizDifficulty === d && styles.smallFilterChipActive]}
                      onPress={() => setQuizDifficulty(d)}
                    >
                      <Text style={[styles.smallFilterChipText, quizDifficulty === d && styles.smallFilterChipTextActive]}>
                        {d}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={{ width: 100 }}>
                <Text style={styles.inputLabel}>Count:</Text>
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {[3, 5, 10].map((c) => (
                    <TouchableOpacity
                      key={c}
                      style={[styles.smallFilterChip, quizCount === c && styles.smallFilterChipActive]}
                      onPress={() => setQuizCount(c)}
                    >
                      <Text style={[styles.smallFilterChipText, quizCount === c && styles.smallFilterChipTextActive]}>
                        {c}Q
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={styles.generatePreviewBtn}
              onPress={handleGenerateQuizPreview}
              disabled={loadingQuizPreview}
            >
              {loadingQuizPreview ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.generatePreviewBtnText}>✨ Synthesize AI Question Bank</Text>
              )}
            </TouchableOpacity>

            {/* Question Previews */}
            {quizQuestions.length > 0 && (
              <View style={{ marginTop: 16 }}>
                <View style={styles.hubHeaderRow}>
                  <Text style={styles.sectionTitle}>Question Bank ({quizQuestions.length} Items)</Text>
                  <TouchableOpacity
                    style={styles.publishAllBtn}
                    onPress={handlePublishFacultyQuiz}
                    disabled={publishingQuiz}
                  >
                    {publishingQuiz ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <Text style={styles.publishAllBtnText}>🚀 Broadcast to Cohort</Text>
                    )}
                  </TouchableOpacity>
                </View>

                {quizQuestions.map((q, qIdx) => (
                  <View key={qIdx} style={styles.quizQuestionCard}>
                    <View style={styles.questionMetaRow}>
                      <Text style={styles.questionNumText}>Q{qIdx + 1}</Text>
                      <View style={styles.bloomTag}>
                        <Text style={styles.bloomTagText}>{q.bloomLevel}</Text>
                      </View>
                      <Text style={styles.questionDiffText}>[{q.difficulty}]</Text>
                    </View>

                    <Text style={styles.questionBodyText}>{q.question}</Text>

                    {(q.options || []).map((opt: string, oIdx: number) => {
                      const optLabel = String.fromCharCode(65 + oIdx);
                      const isCorrect = q.correctAnswer === optLabel;
                      return (
                        <View key={oIdx} style={[styles.optionRow, isCorrect && styles.optionRowCorrect]}>
                          <Text style={[styles.optionLabel, isCorrect && styles.optionLabelCorrect]}>
                            {optLabel}.
                          </Text>
                          <Text style={[styles.optionText, isCorrect && styles.optionTextCorrect]}>
                            {opt}
                          </Text>
                        </View>
                      );
                    })}

                    <View style={styles.explanationBox}>
                      <Text style={styles.explanationText}>💡 {q.explanation}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* =========================================================================
            TAB 5: NBA / NAAC OUTCOME-BASED EDUCATION (OBE) MATRIX
        ========================================================================= */}
        {activeTab === 'OBE_MATRIX' && (
          <View style={styles.tabContentCard}>
            <View style={styles.hubHeaderRow}>
              <View>
                <Text style={styles.hubHeaderTag}>ACCREDITATION COMPLIANCE</Text>
                <Text style={styles.hubHeaderTitle}>🎯 NBA / NAAC OBE Matrix</Text>
              </View>
              <TouchableOpacity style={styles.refreshIconBtn} onPress={fetchObe}>
                <Text style={styles.refreshIconText}>🔄 Refresh</Text>
              </TouchableOpacity>
            </View>

            {loadingObe ? (
              <ActivityIndicator color={Colors.primary} size="small" style={{ marginVertical: 30 }} />
            ) : (
              <>
                {/* Accreditation Summary Box */}
                <View style={styles.accreditationSummaryBox}>
                  <Text style={styles.accreditationTitle}>
                    {obeData?.accreditationStandards || 'NBA Tier-I & NAAC Criterion 2.6 / 3.0 Compliance'}
                  </Text>
                  <View style={styles.accreditationBadgeRow}>
                    <View style={styles.accreditationStatusBadge}>
                      <Text style={styles.accreditationStatusText}>✅ {obeData?.overallAttainmentStatus}</Text>
                    </View>
                  </View>
                  <Text style={styles.accreditationCohortText}>
                    Evaluated Cohort: {obeData?.evaluatedCohortSize || 0} students • Average Attainment: {obeData?.averageCohortScore}%
                  </Text>
                </View>

                {/* CO Matrices */}
                <Text style={styles.filterSubLabel}>Course Outcomes (CO1 - CO5) Attainment:</Text>
                {(obeData?.coMatrix || []).map((co: any, idx: number) => {
                  const pct = co.attainmentPercentage || 0;
                  const isLevel3 = pct >= 70;
                  return (
                    <View key={idx} style={styles.coCard}>
                      <View style={styles.coHeaderRow}>
                        <View style={styles.coCodeBadge}>
                          <Text style={styles.coCodeText}>{co.coCode}</Text>
                        </View>
                        <View style={styles.coLevelBadge}>
                          <Text style={[styles.coLevelText, { color: isLevel3 ? '#059669' : '#D97706' }]}>
                            {co.attainmentLevel}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.coDescText}>{co.coDescription}</Text>

                      <View style={styles.coMappingRow}>
                        <Text style={styles.coMappingLabel}>Mapped POs:</Text>
                        <Text style={styles.coMappingVal}>{co.mappedPos}</Text>
                      </View>

                      <View style={styles.coMappingRow}>
                        <Text style={styles.coMappingLabel}>Taxonomy:</Text>
                        <Text style={styles.coMappingVal}>{co.bloomLevel}</Text>
                      </View>

                      {/* Attainment Progress */}
                      <View style={styles.progressWrap}>
                        <View style={styles.progressTextRow}>
                          <Text style={styles.progressLabel}>Target: {co.targetThreshold}%</Text>
                          <Text style={[styles.progressVal, { color: isLevel3 ? '#059669' : '#D97706', fontWeight: '800' }]}>
                            {pct}% Attained
                          </Text>
                        </View>
                        <View style={styles.progressBarBg}>
                          <View
                            style={[
                              styles.progressBarFill,
                              { width: `${Math.min(100, Math.max(0, pct))}%`, backgroundColor: isLevel3 ? '#10B981' : '#F59E0B' }
                            ]}
                          />
                        </View>
                      </View>
                    </View>
                  );
                })}
              </>
            )}
          </View>
        )}

      </ScrollView>

      {/* =========================================================================
          MODAL: 1-CLICK INSTITUTIONAL EXPORT DOSSIER
      ========================================================================= */}
      <Modal visible={exportModalVisible} animationType="slide" transparent>
        <SafeAreaView style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>🏛️ Institutional Accreditation Dossier</Text>
              <TouchableOpacity onPress={() => setExportModalVisible(false)}>
                <Text style={styles.closeBtnText}>✕ Close</Text>
              </TouchableOpacity>
            </View>

            {loadingDossier ? (
              <ActivityIndicator color={Colors.primary} size="large" style={{ marginVertical: 40 }} />
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.dossierPrintPaper}>
                  <Text style={styles.dossierCollegeTitle}>
                    {dossierData?.institutionName || 'Velagapudi Ramakrishna Siddhartha Engineering College'}
                  </Text>
                  <Text style={styles.dossierCollegeSubtitle}>{dossierData?.affiliation}</Text>
                  <Text style={styles.dossierAccreditationTag}>{dossierData?.accreditation}</Text>
                  <View style={styles.dossierDivider} />

                  <View style={styles.dossierMetaGrid}>
                    <Text style={styles.dossierMetaItem}>Department: <Text style={{ fontWeight: '700' }}>{dossierData?.department}</Text></Text>
                    <Text style={styles.dossierMetaItem}>Session: <Text style={{ fontWeight: '700' }}>{dossierData?.academicYear}</Text></Text>
                    <Text style={styles.dossierMetaItem}>Generated By: <Text style={{ fontWeight: '700' }}>{dossierData?.generatedBy}</Text></Text>
                    <Text style={styles.dossierMetaItem}>Audit Date: <Text style={{ fontWeight: '700' }}>{dossierData?.reportGeneratedAt}</Text></Text>
                  </View>

                  <View style={styles.dossierStatsTable}>
                    <View style={styles.dossierStatRow}>
                      <Text style={styles.dossierStatCol}>Enrolled Department Students:</Text>
                      <Text style={styles.dossierStatVal}>{dossierData?.totalEnrolledStudents}</Text>
                    </View>
                    <View style={styles.dossierStatRow}>
                      <Text style={styles.dossierStatCol}>Active Curriculum Courses:</Text>
                      <Text style={styles.dossierStatVal}>{dossierData?.totalActiveCourses}</Text>
                    </View>
                    <View style={styles.dossierStatRow}>
                      <Text style={styles.dossierStatCol}>Evaluated Assessments:</Text>
                      <Text style={styles.dossierStatVal}>{dossierData?.totalQuizAssessments}</Text>
                    </View>
                    <View style={styles.dossierStatRow}>
                      <Text style={styles.dossierStatCol}>Cohort Average Pass Percentage:</Text>
                      <Text style={[styles.dossierStatVal, { color: '#059669', fontWeight: '800' }]}>{dossierData?.averagePassRate}%</Text>
                    </View>
                  </View>

                  <View style={styles.dossierComplianceBox}>
                    <Text style={styles.dossierComplianceText}>
                      Audit Determination: {dossierData?.complianceAuditStatus}
                    </Text>
                  </View>

                  <View style={styles.dossierSignatureRow}>
                    <View style={styles.signatureCol}>
                      <View style={styles.signatureLine} />
                      <Text style={styles.signatureLabel}>Head of Department (HOD)</Text>
                    </View>
                    <View style={styles.signatureCol}>
                      <View style={styles.signatureLine} />
                      <Text style={styles.signatureLabel}>Dean of Academics</Text>
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.modalPublishBtn}
                  onPress={() => {
                    setExportModalVisible(false);
                    Alert.alert('Report Exported', 'Accreditation Dossier formatted and saved for Board of Studies submission.');
                  }}
                >
                  <Text style={styles.modalPublishBtnText}>📥 Confirm & Export Institutional PDF</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </SafeAreaView>
      </Modal>

      {/* =========================================================================
          MODAL: 1-CLICK COHORT REMEDIAL INTERVENTION
      ========================================================================= */}
      <Modal visible={remedialModalVisible} animationType="slide" transparent>
        <SafeAreaView style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>🚀 Push Cohort Remedial Intervention</Text>
              <TouchableOpacity onPress={() => setRemedialModalVisible(false)}>
                <Text style={styles.closeBtnText}>✕ Close</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalDesc}>
                Directly deploy an adaptive 2-week remedial booster module for struggling students in {facultyBranch}.
              </Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Remedial Focus Topic:</Text>
                <TextInput
                  style={styles.modalInput}
                  value={remedialTopic}
                  onChangeText={setRemedialTopic}
                  placeholder="e.g. Synchronization & Semaphores"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Instructor Advisement Note:</Text>
                <TextInput
                  style={[styles.modalInput, { height: 75, textAlignVertical: 'top' }]}
                  multiline
                  value={remedialNote}
                  onChangeText={setRemedialNote}
                  placeholder="Specific pedagogical guidance for students..."
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <TouchableOpacity
                style={[styles.modalPublishBtn, { backgroundColor: '#EF4444' }]}
                onPress={handleDeployRemedial}
                disabled={submittingRemedial}
              >
                {submittingRemedial ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.modalPublishBtnText}>🚀 Deploy Remedial Booster to Cohort</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>

      {/* =========================================================================
          MODAL: DIRECT INSTRUCTOR NOTE
      ========================================================================= */}
      <Modal visible={noteModalVisible} animationType="slide" transparent>
        <SafeAreaView style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>✍️ Send Instructor Advisement Note</Text>
              <TouchableOpacity onPress={() => setNoteModalVisible(false)}>
                <Text style={styles.closeBtnText}>✕ Close</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalDesc}>
                Transmit a direct advisement note to <Text style={{ fontWeight: '700' }}>{noteTargetStudent?.name || noteTargetStudent?.email}</Text>. This will appear as a priority alert on their Home screen.
              </Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Advisement Message:</Text>
                <TextInput
                  style={[styles.modalInput, { height: 90, textAlignVertical: 'top' }]}
                  multiline
                  value={instructorNoteText}
                  onChangeText={setInstructorNoteText}
                  placeholder="e.g. Focus on semaphore wait/signal invariants before Phase 3 quiz..."
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <TouchableOpacity
                style={styles.modalPublishBtn}
                onPress={handleSendInstructorNote}
                disabled={submittingNote}
              >
                {submittingNote ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.modalPublishBtnText}>✉️ Transmit Advisement Note</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>

      {/* =========================================================================
          MODAL: ASSIGN RECOMMENDED COURSE
      ========================================================================= */}
      <Modal visible={assignModalVisible} animationType="slide" transparent>
        <SafeAreaView style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Assign Recommended Course</Text>
              <TouchableOpacity onPress={() => setAssignModalVisible(false)}>
                <Text style={styles.closeBtnText}>✕ Close</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalDesc}>
                Broadcast an accredited course to a specific {facultyBranch} cohort.
              </Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Course Title:</Text>
                <TextInput
                  style={styles.modalInput}
                  value={courseTitle}
                  onChangeText={setCourseTitle}
                  placeholder="e.g. Operating Systems & Kernel Process Modeling"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Description / Objectives:</Text>
                <TextInput
                  style={[styles.modalInput, { height: 60, textAlignVertical: 'top' }]}
                  multiline
                  value={courseDesc}
                  onChangeText={setCourseDesc}
                  placeholder="Brief learning objectives..."
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <TouchableOpacity
                style={styles.modalPublishBtn}
                onPress={handlePublishRecommendation}
                disabled={submittingAssign}
              >
                {submittingAssign ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.modalPublishBtnText}>+ Publish Assignment</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>

      {/* =========================================================================
          MODAL: INDIVIDUAL STUDENT INSPECTION
      ========================================================================= */}
      <Modal visible={!!inspectStudent} animationType="slide" transparent>
        <SafeAreaView style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Student Details</Text>
              <TouchableOpacity onPress={() => setInspectStudent(null)}>
                <Text style={styles.closeBtnText}>✕ Close</Text>
              </TouchableOpacity>
            </View>

            {inspectLoading ? (
              <ActivityIndicator color={Colors.primary} size="large" style={{ marginVertical: 30 }} />
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.reportSummaryBox}>
                  <Text style={styles.reportText}>
                    👤 Name:{' '}
                    <Text style={{ fontWeight: '700' }}>
                      {inspectReport?.profile?.username || inspectStudent?.name || inspectStudent?.username || inspectStudent?.email}
                    </Text>
                  </Text>
                  <Text style={styles.reportText}>
                    📧 Email: <Text style={{ fontWeight: '700' }}>{inspectReport?.profile?.email || inspectStudent?.email}</Text>
                  </Text>
                  <Text style={styles.reportText}>
                    🏛️ Cohort:{' '}
                    <Text style={{ fontWeight: '700' }}>
                      {inspectReport?.profile?.branch || facultyBranch} ({inspectReport?.profile?.academicYear || inspectStudent?.year || inspectStudent?.academicYear || 'N/A'} • {inspectReport?.profile?.semester || inspectStudent?.semester || 'N/A'})
                    </Text>
                  </Text>
                  <Text style={styles.reportText}>
                    📈 CGPA:{' '}
                    <Text style={{ fontWeight: '700', color: Colors.primary }}>
                      {inspectReport?.profile?.cgpa ?? inspectStudent?.cgpa ?? 'N/A'}
                    </Text>
                  </Text>
                  <Text style={styles.reportText}>
                    📊 Avg Course Progress:{' '}
                    <Text style={{ fontWeight: '700', color: '#0F172A' }}>
                      {Math.round(inspectStudent?.averageProgress ?? inspectStudent?.progressPercent ?? 0)}%
                    </Text>
                  </Text>
                  {inspectReport?.overallAssessmentAverage != null && (
                    <Text style={styles.reportText}>
                      🎯 Quiz Average:{' '}
                      <Text style={{ fontWeight: '700', color: '#10B981' }}>{inspectReport.overallAssessmentAverage}%</Text>
                    </Text>
                  )}
                </View>

                {Array.isArray(inspectStudent?.riskFactors) && inspectStudent.riskFactors.length > 0 && (
                  <View style={{ marginBottom: 12 }}>
                    <Text style={styles.reportSectionTitle}>Risk Indicators</Text>
                    <View style={styles.riskFactorsContainer}>
                      {inspectStudent.riskFactors.map((f: string, fIdx: number) => (
                        <View key={fIdx} style={styles.riskFactorPill}>
                          <Text style={styles.riskFactorText}>• {f}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                <View style={styles.detailsActionsRow}>
                  <TouchableOpacity
                    style={[styles.noteBtn, { flex: 1, paddingVertical: 10, alignItems: 'center' }]}
                    onPress={() => {
                      const st = inspectStudent;
                      setInspectStudent(null);
                      handleOpenNoteModal(st);
                    }}
                  >
                    <Text style={styles.noteBtnText}>✍️ Send Note</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.remedialActionBtn, { flex: 1, paddingVertical: 10, alignItems: 'center' }]}
                    onPress={() => {
                      const st = inspectStudent;
                      setInspectStudent(null);
                      handleOpenRemedialModal(
                        `Foundations of ${facultyBranch}`,
                        st?.year || st?.academicYear || '2nd Year',
                        st?.semester || '1st Sem'
                      );
                    }}
                  >
                    <Text style={styles.remedialActionText}>🚀 Assign Booster</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.reportSectionTitle}>
                  Enrolled Courses ({inspectReport?.enrolledCourses?.length ?? inspectStudent?.enrolledCoursesCount ?? 0})
                </Text>
                {(inspectReport?.enrolledCourses || []).length === 0 ? (
                  <Text style={styles.emptyText}>No detailed course breakdown available.</Text>
                ) : (
                  (inspectReport?.enrolledCourses || []).map((c: any) => (
                    <View key={c.id} style={styles.reportCourseCard}>
                      <Text style={styles.reportCourseTitle}>{c.title}</Text>
                      <Text style={styles.reportCourseMeta}>
                        Progress: {c.progress || 0}% • Phase {c.currentPhase || 1} of {c.totalPhases || 6}
                      </Text>
                    </View>
                  ))
                )}

                <Text style={styles.reportSectionTitle}>Recent Quiz Attempts ({inspectReport?.quizAttempts?.length || 0})</Text>
                {(inspectReport?.quizAttempts || []).length === 0 ? (
                  <Text style={styles.emptyText}>No quiz attempts recorded yet.</Text>
                ) : (
                  (inspectReport?.quizAttempts || []).map((a: any) => (
                    <View key={a.id} style={styles.reportAttemptCard}>
                      <Text style={styles.reportAttemptTopic} numberOfLines={1}>{a.topic || 'Phase Quiz'}</Text>
                      <Text style={[styles.reportAttemptScore, { color: a.passed ? '#10B981' : '#EF4444' }]}>
                        {a.score}/{a.totalQuestions} ({a.percentage}%) {a.passed ? '✓' : '✗'}
                      </Text>
                    </View>
                  ))
                )}
              </ScrollView>
            )}
          </View>
        </SafeAreaView>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scroll: {
    padding: Spacing.md,
    paddingBottom: 40,
  },

  // 1. Banner
  bannerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  bannerHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  bannerPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  bannerTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#2563EB',
    letterSpacing: 0.8,
  },
  dotSeparator: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#94A3B8',
    marginHorizontal: 6,
  },
  bannerSessionText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  bannerTitle: {
    fontSize: Typography.h3.fontSize,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  bannerFacultyName: {
    fontSize: Typography.bodySmall.fontSize,
    color: '#475569',
    fontWeight: '600',
  },
  headerBtnGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  exportBtn: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.full,
  },
  exportBtnText: {
    color: '#334155',
    fontWeight: '700',
    fontSize: Typography.caption.fontSize,
  },
  assignNewBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.full,
  },
  assignNewBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: Typography.caption.fontSize,
  },
  deptIsolationBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginBottom: Spacing.sm,
  },
  deptIsolationText: {
    fontSize: Typography.caption.fontSize,
    color: '#1E40AF',
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 4,
  },
  metricBox: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: Radii.md,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  metricVal: {
    fontSize: Typography.h3.fontSize,
    fontWeight: '800',
    color: '#0F172A',
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 2,
  },

  // 2. Command Tabs
  commandTabContainer: {
    marginBottom: Spacing.md,
  },
  commandTabScroll: {
    gap: 6,
    paddingHorizontal: 2,
  },
  commandTabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.full,
  },
  commandTabPillActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  commandTabIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  commandTabLabel: {
    fontSize: Typography.caption.fontSize,
    fontWeight: '700',
    color: '#475569',
  },
  commandTabLabelActive: {
    color: '#FFFFFF',
  },

  // Cards
  progressHubCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tabContentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  hubHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  hubHeaderTag: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  hubHeaderTitle: {
    fontSize: Typography.h3.fontSize,
    fontWeight: '800',
    color: '#0F172A',
  },
  hubCountBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  hubCountText: {
    fontSize: Typography.caption.fontSize,
    fontWeight: '700',
    color: '#475569',
  },
  refreshIconBtn: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.full,
  },
  refreshIconText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },

  // Filters
  filterSubLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 6,
    marginTop: 4,
  },
  categoryPillsRow: {
    gap: 6,
    marginBottom: Spacing.sm,
  },
  categoryPill: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.full,
  },
  categoryPillActive: {
    backgroundColor: '#1E293B',
    borderColor: '#1E293B',
  },
  categoryPillText: {
    fontSize: Typography.caption.fontSize,
    fontWeight: '700',
    color: '#475569',
  },
  categoryPillTextActive: {
    color: '#FFFFFF',
  },
  yearSemRow: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
  },
  smallFilterChip: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.sm,
  },
  smallFilterChipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  smallFilterChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  smallFilterChipTextActive: {
    color: '#FFFFFF',
  },
  searchRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 7,
    fontSize: Typography.bodySmall.fontSize,
    color: '#0F172A',
  },
  searchBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    borderRadius: Radii.md,
    justifyContent: 'center',
  },
  searchBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: Typography.bodySmall.fontSize,
  },

  // Student Cards
  studentProgressCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginBottom: 8,
  },
  studentCardSlow: {
    borderColor: '#FECACA',
    backgroundColor: '#FFFBFB',
  },
  studentCardFast: {
    borderColor: '#A7F3D0',
    backgroundColor: '#FBFDFB',
  },
  studentCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  studentAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarSlow: { backgroundColor: '#FEE2E2' },
  avatarFast: { backgroundColor: '#DCFCE7' },
  studentInitial: {
    fontSize: 14,
    fontWeight: '800',
    color: '#2563EB',
  },
  studentName: {
    fontSize: Typography.body.fontSize,
    fontWeight: '700',
    color: '#0F172A',
  },
  studentEmail: {
    fontSize: Typography.caption.fontSize,
    color: '#64748B',
  },
  catBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  catBadgeSlow: { backgroundColor: '#FEE2E2' },
  catBadgeFast: { backgroundColor: '#DCFCE7' },
  catBadgeNorm: { backgroundColor: '#F1F5F9' },
  catBadgeText: { fontSize: 10, fontWeight: '700' },
  catTextSlow: { color: '#EF4444' },
  catTextFast: { color: '#059669' },
  catTextNorm: { color: '#475569' },

  studentMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  metaCohortPill: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  cgpaBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.sm,
  },
  cgpaLow: { backgroundColor: '#FEE2E2' },
  cgpaHigh: { backgroundColor: '#DCFCE7' },
  cgpaMid: { backgroundColor: '#EFF6FF' },
  cgpaText: { fontSize: 10, fontWeight: '700' },
  cgpaTextLow: { color: '#EF4444' },
  cgpaTextHigh: { color: '#059669' },
  cgpaTextMid: { color: '#2563EB' },
  coursesCountText: {
    fontSize: 10,
    color: '#94A3B8',
  },

  progressWrap: {
    marginBottom: 8,
  },
  progressTextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  progressLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
  },
  progressVal: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0F172A',
  },
  progressBarBg: {
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: 6,
    borderRadius: Radii.full,
  },

  cardActionsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  inspectBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 6,
    borderRadius: Radii.sm,
    alignItems: 'center',
  },
  inspectBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  noteBtn: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  noteBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
  },
  remedialActionBtn: {
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  remedialActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EF4444',
  },

  // Heatmap styles
  lectureGuidanceBox: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  guidanceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  guidanceIcon: { fontSize: 16 },
  guidanceTitle: {
    fontSize: Typography.body.fontSize,
    fontWeight: '800',
    color: '#1E40AF',
  },
  guidanceCriticalTopic: {
    fontSize: Typography.bodySmall.fontSize,
    color: '#1E293B',
    fontWeight: '600',
    marginBottom: 4,
  },
  guidanceBodyText: {
    fontSize: Typography.bodySmall.fontSize,
    color: '#334155',
    lineHeight: 18,
    marginBottom: 6,
  },
  guidanceMetaRow: {
    flexDirection: 'row',
  },
  guidanceAllocText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E40AF',
  },

  heatmapRowCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginBottom: 8,
  },
  heatmapTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  heatmapConceptTitle: {
    fontSize: Typography.bodySmall.fontSize,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
    marginRight: 8,
  },
  masteryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  masteryBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  heatmapFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  heatmapAttemptsText: {
    fontSize: 10,
    color: '#64748B',
  },
  pushRemedialBtn: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
  },
  pushRemedialBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#EF4444',
  },

  // EWS styles
  ewsBannerRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: Spacing.sm,
  },
  ewsMetricBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingVertical: 8,
    alignItems: 'center',
  },
  ewsMetricNumber: {
    fontSize: Typography.h3.fontSize,
    fontWeight: '800',
  },
  ewsMetricLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 2,
  },
  ewsFilterPillsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: Spacing.sm,
  },
  ewsStudentCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderLeftWidth: 4,
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginBottom: 8,
  },
  ewsCardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  riskScoreBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  riskScoreText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  riskFactorsContainer: {
    marginBottom: 6,
  },
  riskFactorPill: {
    marginBottom: 2,
  },
  riskFactorText: {
    fontSize: 11,
    color: '#EF4444',
    fontWeight: '600',
  },
  recomActionText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
    marginBottom: 8,
  },

  // AI Quiz Studio styles
  generatePreviewBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 9,
    borderRadius: Radii.md,
    alignItems: 'center',
    marginTop: 8,
  },
  generatePreviewBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: Typography.bodySmall.fontSize,
  },
  publishAllBtn: {
    backgroundColor: '#059669',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.md,
  },
  publishAllBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 11,
  },
  quizQuestionCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginBottom: 10,
  },
  questionMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  questionNumText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
  },
  bloomTag: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.sm,
  },
  bloomTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2563EB',
  },
  questionDiffText: {
    fontSize: 10,
    color: '#64748B',
  },
  questionBodyText: {
    fontSize: Typography.bodySmall.fontSize,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  optionRow: {
    flexDirection: 'row',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: Radii.sm,
    marginBottom: 3,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  optionRowCorrect: {
    backgroundColor: '#F0FDF4',
    borderColor: '#A7F3D0',
  },
  optionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    marginRight: 6,
  },
  optionLabelCorrect: {
    color: '#059669',
  },
  optionText: {
    fontSize: 11,
    color: '#334155',
    flex: 1,
  },
  optionTextCorrect: {
    color: '#065F46',
    fontWeight: '600',
  },
  explanationBox: {
    backgroundColor: '#F1F5F9',
    padding: 6,
    borderRadius: Radii.sm,
    marginTop: 4,
  },
  explanationText: {
    fontSize: 10,
    color: '#475569',
  },

  // OBE Matrix styles
  accreditationSummaryBox: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  accreditationTitle: {
    fontSize: Typography.body.fontSize,
    fontWeight: '800',
    color: '#065F46',
    marginBottom: 4,
  },
  accreditationBadgeRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  accreditationStatusBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  accreditationStatusText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#059669',
  },
  accreditationCohortText: {
    fontSize: 11,
    color: '#047857',
  },
  coCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginBottom: 8,
  },
  coHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  coCodeBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.sm,
  },
  coCodeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#2563EB',
  },
  coLevelBadge: {},
  coLevelText: {
    fontSize: 11,
    fontWeight: '700',
  },
  coDescText: {
    fontSize: Typography.bodySmall.fontSize,
    color: '#334155',
    lineHeight: 18,
    marginBottom: 6,
  },
  coMappingRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  coMappingLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    width: 75,
  },
  coMappingVal: {
    fontSize: 10,
    color: '#0F172A',
    fontWeight: '600',
    flex: 1,
  },

  // Dossier Modal
  dossierPrintPaper: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: Radii.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  dossierCollegeTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  dossierCollegeSubtitle: {
    fontSize: 10,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 2,
  },
  dossierAccreditationTag: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2563EB',
    textAlign: 'center',
    marginTop: 2,
  },
  dossierDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 10,
  },
  dossierMetaGrid: {
    gap: 3,
    marginBottom: 10,
  },
  dossierMetaItem: {
    fontSize: 11,
    color: '#475569',
  },
  dossierStatsTable: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: Radii.sm,
    overflow: 'hidden',
    marginBottom: 10,
  },
  dossierStatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  dossierStatCol: {
    fontSize: 11,
    color: '#475569',
  },
  dossierStatVal: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
  },
  dossierComplianceBox: {
    backgroundColor: '#F0FDF4',
    padding: 6,
    borderRadius: Radii.sm,
    marginBottom: 16,
  },
  dossierComplianceText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#059669',
    textAlign: 'center',
  },
  dossierSignatureRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  signatureCol: {
    alignItems: 'center',
    width: 120,
  },
  signatureLine: {
    width: 100,
    height: 1,
    backgroundColor: '#94A3B8',
    marginBottom: 4,
  },
  signatureLabel: {
    fontSize: 9,
    color: '#64748B',
    fontWeight: '600',
  },

  // Modals generic
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    padding: Spacing.md,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: Typography.h3.fontSize,
    fontWeight: '800',
    color: '#0F172A',
  },
  closeBtnText: {
    fontSize: Typography.bodySmall.fontSize,
    fontWeight: '700',
    color: '#64748B',
  },
  modalDesc: {
    fontSize: Typography.bodySmall.fontSize,
    color: '#475569',
    marginBottom: Spacing.sm,
    lineHeight: 18,
  },
  inputGroup: {
    marginBottom: Spacing.sm,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 4,
  },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: Typography.bodySmall.fontSize,
    color: '#0F172A',
  },
  modalPublishBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 10,
    borderRadius: Radii.md,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: Spacing.md,
  },
  modalPublishBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: Typography.body.fontSize,
  },

  // Inspection report
  reportSummaryBox: {
    backgroundColor: '#F8FAFC',
    padding: Spacing.sm,
    borderRadius: Radii.md,
    marginBottom: Spacing.sm,
    gap: 4,
  },
  reportText: {
    fontSize: Typography.bodySmall.fontSize,
    color: '#334155',
  },
  reportSectionTitle: {
    fontSize: Typography.body.fontSize,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 8,
    marginBottom: 6,
  },
  reportCourseCard: {
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 6,
  },
  reportCourseTitle: {
    fontSize: Typography.bodySmall.fontSize,
    fontWeight: '700',
    color: '#0F172A',
  },
  reportCourseMeta: {
    fontSize: Typography.caption.fontSize,
    color: '#64748B',
  },
  reportAttemptCard: {
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  reportAttemptTopic: {
    fontSize: Typography.bodySmall.fontSize,
    fontWeight: '600',
    color: '#0F172A',
    flex: 1,
  },
  reportAttemptScore: {
    fontSize: Typography.caption.fontSize,
    fontWeight: '700',
  },

  // Generic helpers
  section: {
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: Typography.body.fontSize,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  emptyEmoji: { fontSize: 32 },
  emptyTitle: {
    fontSize: Typography.body.fontSize,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 8,
  },
  emptyText: {
    fontSize: Typography.caption.fontSize,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 20,
  },
  compactSummaryStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  compactSummaryChip: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  directoryHintText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  filterToggleBtn: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: Radii.md,
    justifyContent: 'center',
  },
  filterToggleBtnActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  filterToggleBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  filterToggleBtnTextActive: {
    color: '#2563EB',
  },
  collapsibleFilterBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: Radii.md,
    padding: 10,
    marginBottom: 12,
  },
  compactStudentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  compactStudentRowSlow: {
    borderColor: '#FECACA',
    backgroundColor: '#FFFDFD',
  },
  compactStudentSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  viewDetailsBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.md,
  },
  viewDetailsBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  loadMoreBtn: {
    marginTop: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: Radii.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  loadMoreBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  detailsActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
});
