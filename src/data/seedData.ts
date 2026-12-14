import {
  Course,
  Enrollment,
  ForumPost,
  ForumReply,
  Lesson,
  PresenceLog,
  PublicProfile,
  UserProfile,
} from '../types/kagglearn';

export const SEED_COURSE_IMAGES = {
  pythonDs: '/assets/courses/python-pipelines.jpg',
  mlSystems: '/assets/courses/ml-systems.jpg',
  distributedSql: '/assets/courses/distributed-sql.jpg',
  appliedNlp: '/assets/courses/applied-nlp.jpg',
  facultyAvatar: '/src/assets/images/avatar_faculty_lead_1797261794360.jpg',
};

export const PROFILE_BANNER_IMAGE = '/assets/courses/profile-banner.jpg';

export const CURATED_COURSE_THUMBNAILS = [
  { label: 'Terraced Hills (Data)', url: SEED_COURSE_IMAGES.pythonDs },
  { label: 'Sky Archway (ML)', url: SEED_COURSE_IMAGES.mlSystems },
  { label: 'Canal Colonnade (SQL)', url: SEED_COURSE_IMAGES.distributedSql },
  { label: 'Coastal Horizon (NLP)', url: SEED_COURSE_IMAGES.appliedNlp },
];

const NOW = Date.now();
const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

export const DEMO_USERS: UserProfile[] = [
  {
    uid: 'demo-student-01',
    displayName: 'Nadia Benjelloun',
    email: 'nadia.benjelloun@pfel.edu',
    photoURL: '',
    role: 'student',
    bio: 'M2 Data & Systems Engineering candidate focusing on reproducible pipelines, tabular ML, and distributed query engines.',
    headline: 'M2 Data Engineering Student · PFEL Cohort 2026',
    department: 'Computer Science & Data Systems',
    createdAt: NOW - 45 * DAY,
    updatedAt: NOW - 2 * HOUR,
  },
  {
    uid: 'faculty-claire-01',
    displayName: 'Dr. Claire Laurent',
    email: 'claire.laurent@pfel.edu',
    photoURL: SEED_COURSE_IMAGES.facultyAvatar,
    role: 'teacher',
    bio: 'Associate Professor of Applied Machine Learning & NLP. Lead author of the PFEL Reproducible Data Curriculum.',
    headline: 'Associate Professor · Applied ML & NLP',
    department: 'Department of Data Science & AI',
    createdAt: NOW - 180 * DAY,
    updatedAt: NOW - 1 * DAY,
  },
  {
    uid: 'faculty-henri-02',
    displayName: 'Prof. Henri Moreau',
    email: 'henri.moreau@pfel.edu',
    photoURL: '',
    role: 'teacher',
    bio: 'Principal Systems Researcher covering gradient-boosted trees, production model monitoring, and evaluation harnesses.',
    headline: 'Professor · Machine Learning Systems',
    department: 'School of Engineering & Systems',
    createdAt: NOW - 160 * DAY,
    updatedAt: NOW - 3 * DAY,
  },
  {
    uid: 'faculty-tariq-03',
    displayName: 'Prof. Tariq Benali',
    email: 'tariq.benali@pfel.edu',
    photoURL: '',
    role: 'teacher',
    bio: 'Database architect researching columnar storage formats, vectorized execution, and analytical SQL optimization.',
    headline: 'Professor · Distributed Databases',
    department: 'Distributed Systems Lab',
    createdAt: NOW - 140 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  {
    uid: 'demo-student-02',
    displayName: 'Lucas Mercier',
    email: 'lucas.mercier@pfel.edu',
    photoURL: '',
    role: 'student',
    bio: 'Final-year software engineering student building real-time analytical pipelines and benchmarking PyTorch models.',
    headline: 'Engineering Student · Distributed Systems Track',
    department: 'Computer Science & Data Systems',
    createdAt: NOW - 32 * DAY,
    updatedAt: NOW - 6 * HOUR,
  },
  {
    uid: 'demo-student-03',
    displayName: 'Youssef El Amrani',
    email: 'youssef.elamrani@pfel.edu',
    photoURL: '',
    role: 'student',
    bio: 'Focused on practical Kaggle-style tabular feature engineering and clean evaluation metrics.',
    headline: 'M1 Applied Statistics & Computing',
    department: 'Mathematics & Data Science',
    createdAt: NOW - 28 * DAY,
    updatedAt: NOW - 12 * HOUR,
  },
  {
    uid: 'admin-pfel-01',
    displayName: 'Sami Reguig',
    email: 'reguig763@gmail.com',
    photoURL: '',
    role: 'admin',
    bio: 'PFEL Learning Hub Platform Administrator overseeing faculty onboarding, course catalog governance, and cohort analytics.',
    headline: 'Platform Administrator · PFEL Learning Hub',
    department: 'Academic Infrastructure & EdTech',
    createdAt: NOW - 200 * DAY,
    updatedAt: NOW - 1 * HOUR,
  },
];

export const SEED_PUBLIC_PROFILES: PublicProfile[] = DEMO_USERS.map(
  ({ email: _email, ...publicFields }) => publicFields
);

export interface ReadyTestAccount {
  uid: string;
  label: string;
  summary: string;
  capabilities: string[];
  user: UserProfile;
}

export const READY_TEST_ACCOUNTS: ReadyTestAccount[] = [
  {
    uid: 'demo-student-01',
    label: 'Student (Primary)',
    summary: 'Enrolled in 3 courses (50%, 33%, 100%) with active presence heatmap and forum threads.',
    capabilities: ['Enroll & complete lessons', 'Take quizzes', 'Post, vote & reply in forums'],
    user: DEMO_USERS.find((u) => u.uid === 'demo-student-01')!,
  },
  {
    uid: 'demo-student-02',
    label: 'Student (Peer)',
    summary: 'Distributed SQL track student with distinct evening study heatmap and resource posts.',
    capabilities: ['Compare individual heatmaps', 'Vote & reply as peer learner', 'Enroll in new modules'],
    user: DEMO_USERS.find((u) => u.uid === 'demo-student-02')!,
  },
  {
    uid: 'faculty-claire-01',
    label: 'Teacher / Instructor',
    summary: 'Lead faculty for Python DS & Applied NLP with verified answers and cohort analytics.',
    capabilities: ['Create & edit courses/lessons', 'Upload local PC files', 'Pin & verify forum answers', 'Inspect cohort vs student heatmaps'],
    user: DEMO_USERS.find((u) => u.uid === 'faculty-claire-01')!,
  },
  {
    uid: 'admin-pfel-01',
    label: 'Platform Admin',
    summary: 'Full PFEL governance console with RBAC role assignment and idempotent catalog seeding.',
    capabilities: ['Manage user roles (RBAC)', 'Seed & moderate catalog', 'Platform-wide presence analytics'],
    user: DEMO_USERS.find((u) => u.uid === 'admin-pfel-01')!,
  },
];

export const SEED_COURSES: Course[] = [
  {
    id: 'course-python-ds',
    slug: 'python-data-science',
    title: 'Python for Data Science & Reproducible Pipelines',
    subtitle: 'Master vectorized NumPy, clean Pandas transformations, and deterministic notebook workflows.',
    description:
      'Designed as the core PFEL foundation module. Build reproducible exploratory data analysis pipelines, handle missingness and leakage cleanly, and package repeatable transformations with unit-tested Python modules.',
    level: 'Beginner',
    category: 'Data Science',
    thumbnailUrl: SEED_COURSE_IMAGES.pythonDs,
    instructorId: 'faculty-claire-01',
    instructorName: 'Dr. Claire Laurent',
    instructorTitle: 'Associate Professor · Data Science',
    estimatedHours: 8,
    lessonCount: 4,
    enrolledCount: 284,
    tags: ['python', 'pandas', 'numpy', 'eda'],
    published: true,
    createdAt: NOW - 30 * DAY,
    updatedAt: NOW - 2 * DAY,
  },
  {
    id: 'course-ml-systems',
    slug: 'ml-engineering-systems',
    title: 'Machine Learning Systems & Model Evaluation',
    subtitle: 'Cross-validation strategies, gradient boosting tuning, calibration, and drift detection.',
    description:
      'Bridge the gap between notebook prototypes and dependable ML systems. Covers stratified and grouped k-fold validation, LightGBM/XGBoost feature diagnostics, probability calibration, and offline/online evaluation parity.',
    level: 'Intermediate',
    category: 'Machine Learning',
    thumbnailUrl: SEED_COURSE_IMAGES.mlSystems,
    instructorId: 'faculty-henri-02',
    instructorName: 'Prof. Henri Moreau',
    instructorTitle: 'Professor · ML Systems',
    estimatedHours: 12,
    lessonCount: 3,
    enrolledCount: 196,
    tags: ['xgboost', 'validation', 'mlops', 'metrics'],
    published: true,
    createdAt: NOW - 24 * DAY,
    updatedAt: NOW - 1 * DAY,
  },
  {
    id: 'course-distributed-sql',
    slug: 'distributed-sql-warehouses',
    title: 'Distributed SQL, Indexing & Analytical Warehouses',
    subtitle: 'Columnar storage internals, query plan analysis, window functions, and partitioning.',
    description:
      'An advanced deep dive into modern OLAP query engines. Analyze execution plans with EXPLAIN ANALYZE, optimize multi-terabyte Parquet partitions, and write expressive SQL window pipelines without full table scans.',
    level: 'Advanced',
    category: 'Data Engineering',
    thumbnailUrl: SEED_COURSE_IMAGES.distributedSql,
    instructorId: 'faculty-tariq-03',
    instructorName: 'Prof. Tariq Benali',
    instructorTitle: 'Professor · Distributed Databases',
    estimatedHours: 14,
    lessonCount: 3,
    enrolledCount: 118,
    tags: ['sql', 'olap', 'parquet', 'indexing'],
    published: true,
    createdAt: NOW - 18 * DAY,
    updatedAt: NOW - 3 * DAY,
  },
  {
    id: 'course-applied-nlp',
    slug: 'applied-nlp-transformers',
    title: 'Applied NLP, Attention & Evaluation Benchmarks',
    subtitle: 'From tokenization and TF-IDF baselines to encoder attention matrices and rigorous benchmarks.',
    description:
      'Accessible across experience levels with progressive lab tracks. Build strong lexical baselines first, inspect self-attention weight geometry, and evaluate retrieval and classification pipelines with reproducible metrics.',
    level: 'All Levels',
    category: 'NLP & AI',
    thumbnailUrl: SEED_COURSE_IMAGES.appliedNlp,
    instructorId: 'faculty-claire-01',
    instructorName: 'Dr. Claire Laurent',
    instructorTitle: 'Associate Professor · Data Science',
    estimatedHours: 10,
    lessonCount: 3,
    enrolledCount: 241,
    tags: ['nlp', 'transformers', 'embeddings', 'benchmarks'],
    published: true,
    createdAt: NOW - 12 * DAY,
    updatedAt: NOW - 1 * DAY,
  },
];

export const SEED_LESSONS: Lesson[] = [
  // Course 1: Python for Data Science
  {
    id: 'lesson-py-01',
    courseId: 'course-python-ds',
    order: 1,
    title: 'Vectorized Computation & Memory Layout in NumPy',
    summary: 'Why contiguous C-order arrays outperform Python loops by 50x–120x on numerical workloads.',
    durationMinutes: 25,
    mediaType: 'markdown',
    markdownContent: `## Why Vectorization Matters

Python \`for\` loops dispatch dynamic type checks on every iteration. NumPy delegates contiguous slices directly to compiled SIMD routines, keeping CPU caches warm and avoiding interpreter overhead.

### Key Takeaways
- Prefer **broadcasting** over explicit nested loops for matrix normalization.
- Inspect \`arr.strides\` and \`arr.dtype\` before scaling datasets above 10M rows.
- Use \`float32\` when 7 digits of precision suffice to cut memory footprint in half.

### Practical Checklist for TP 01
1. Profile baseline loop latency using \`time.perf_counter()\`.
2. Replace row-wise scaling with \`(X - mean) / std\`.
3. Assert numerical parity via \`np.allclose(out_loop, out_vec, atol=1e-6)\`.`,
    codeLanguage: 'python',
    codeSnippet: `import numpy as np

rng = np.random.default_rng(42)
X = rng.normal(loc=10.0, scale=2.5, size=(100_000, 16)).astype(np.float32)

# Vectorized Z-score standardization across feature columns
mu = X.mean(axis=0, keepdims=True)
sigma = X.std(axis=0, keepdims=True) + 1e-8
X_norm = (X - mu) / sigma

assert X_norm.shape == X.shape
print("Mean abs deviation:", np.abs(X_norm.mean(axis=0)).max())`,
    externalUrl: 'https://numpy.org/doc/stable/user/basics.broadcasting.html',
    attachments: [
      {
        id: 'att-py-01',
        fileName: 'TP01_NumPy_Broadcasting_Guide.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 482_300,
        storageUrl: 'https://numpy.org/doc/stable/numpy-user.pdf',
        mediaType: 'document',
      },
    ],
    quiz: [
      {
        id: 'q-py-1',
        question: 'Which property explains why a vectorized NumPy operation avoids per-element Python overhead?',
        options: [
          'Homogeneous typed contiguous buffers processed in compiled C/SIMD loops',
          'Automatic multi-node cluster execution by default',
          'Converting floats into JSON strings before math',
          'Disabling garbage collection globally',
        ],
        correctIndex: 0,
        explanation:
          'NumPy arrays store homogeneous C types in contiguous memory, enabling compiled tight loops and SIMD instructions without Python object boxing.',
      },
      {
        id: 'q-py-2',
        question: 'What shape results from broadcasting a (1000, 16) matrix with a (1, 16) column mean vector?',
        options: ['(1, 16)', '(1000, 16)', '(1000, 1)', 'ValueError'],
        correctIndex: 1,
        explanation: 'The leading dimension of size 1 stretches virtually to match 1000 without copying memory.',
      },
    ],
    authorId: 'faculty-claire-01',
    createdAt: NOW - 29 * DAY,
    updatedAt: NOW - 4 * DAY,
  },
  {
    id: 'lesson-py-02',
    courseId: 'course-python-ds',
    order: 2,
    title: 'Leakage-Free Tabular Preprocessing Pipelines',
    summary: 'Video walkthrough on fitting imputers and encoders strictly inside cross-validation folds.',
    durationMinutes: 32,
    mediaType: 'video',
    videoUrl: 'https://www.youtube.com/embed/0B5eIE_1vpU',
    markdownContent: `## Preventing Data Leakage in Tabular Workflows

Computing dataset-wide medians or target encodings *before* splitting train and validation sets leaks validation statistics into training—inflating CV scores while hurting test generalization.

### Pipeline Discipline
- Always wrap imputers, scalers, and encoders inside \`sklearn.pipeline.Pipeline\` or \`ColumnTransformer\`.
- Call \`.fit_transform()\` strictly on \`X_train\`, and \`.transform()\` only on \`X_val\` and \`X_test\`.`,
    codeLanguage: 'python',
    codeSnippet: `from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

numeric_pipe = Pipeline([
    ("imputer", SimpleImputer(strategy="median")),
    ("scaler", StandardScaler()),
])

preprocessor = ColumnTransformer([
    ("num", numeric_pipe, ["age", "session_minutes"]),
    ("cat", OneHotEncoder(handle_unknown="ignore"), ["track", "level"]),
])`,
    externalUrl: 'https://scikit-learn.org/stable/modules/compose.html',
    attachments: [],
    quiz: [
      {
        id: 'q-py-3',
        question: 'When should StandardScaler.fit() be called during 5-fold cross-validation?',
        options: [
          'Once on the combined train + test dataset',
          'Separately inside each fold using only the fold training split',
          'Only on the validation fold',
          'After generating test predictions',
        ],
        correctIndex: 1,
        explanation: 'Fitting inside each fold ensures validation statistics never influence training features.',
      },
    ],
    authorId: 'faculty-claire-01',
    createdAt: NOW - 27 * DAY,
    updatedAt: NOW - 3 * DAY,
  },
  {
    id: 'lesson-py-03',
    courseId: 'course-python-ds',
    order: 3,
    title: 'Audio Briefing: Exploratory Data Audits & Outlier Triage',
    summary: 'Concise 12-minute faculty audio briefing + slide notes on systematic EDA checklists.',
    durationMinutes: 18,
    mediaType: 'audio',
    audioUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3',
    markdownContent: `## Rapid EDA Audit Protocol

Before training any model, run a 5-minute structural audit:
1. **Schema & Cardinality**: Verify primary key uniqueness and categorical cardinality drift.
2. **Temporal Ordering**: Check for timestamp gaps, timezone shifts, or future-dated anomalies.
3. **Missingness Mechanism**: Distinguish MCAR vs MNAR (missingness itself is often predictive signal!).
4. **Target Distribution**: Inspect heavy tails, zero-inflation, and class imbalance ratios.`,
    attachments: [
      {
        id: 'att-py-03',
        fileName: 'EDA_Audit_Checklist_Slides.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 315_400,
        storageUrl: 'https://pandas.pydata.org/Pandas_Cheat_Sheet.pdf',
        mediaType: 'document',
      },
    ],
    quiz: [],
    authorId: 'faculty-claire-01',
    createdAt: NOW - 25 * DAY,
    updatedAt: NOW - 2 * DAY,
  },
  {
    id: 'lesson-py-04',
    courseId: 'course-python-ds',
    order: 4,
    title: 'Quick Check: Reproducible Experiment Packaging',
    summary: 'Verify deterministic seeding, artifact versioning, and clean CSV submission checks.',
    durationMinutes: 15,
    mediaType: 'quiz',
    markdownContent: `## Checkpoint Assessment

Complete the verification questions below to confirm mastery of reproducible Python pipelines and unlock 100% completion on this module.`,
    attachments: [],
    quiz: [
      {
        id: 'q-py-4',
        question: 'Which practice guarantees identical cross-validation splits across teammates?',
        options: [
          'Passing an explicit integer random_state with shuffle=True',
          'Using default system clock entropy',
          'Sorting only after splitting',
          'Exporting screenshots of notebooks',
        ],
        correctIndex: 0,
        explanation: 'A fixed random_state makes StratifiedKFold / KFold indices deterministic across machines.',
      },
    ],
    authorId: 'faculty-claire-01',
    createdAt: NOW - 22 * DAY,
    updatedAt: NOW - 1 * DAY,
  },

  // Course 2: ML Engineering Systems
  {
    id: 'lesson-ml-01',
    courseId: 'course-ml-systems',
    order: 1,
    title: 'Designing Leakage-Proof Cross-Validation Schemes',
    summary: 'Choosing between StratifiedKFold, GroupKFold, and expanding-window TimeSeriesSplit.',
    durationMinutes: 35,
    mediaType: 'markdown',
    markdownContent: `## Trust Your Local CV Above All Else

Your validation split must mirror the **production test split mechanism**:

| Data Structure | Correct Split Strategy | Failure Mode if Ignored |
|---|---|---|
| Imbalanced classification | \`StratifiedKFold\` | High variance fold metrics |
| Multiple rows per user/patient | \`GroupKFold\` | Memorizing user IDs instead of generalizing |
| Forecasting / sequential logs | \`TimeSeriesSplit\` | Look-ahead bias from future seasonality |

### Out-of-Fold (OOF) Diagnostics
Store every fold's validation prediction in an \`oof_preds\` array aligned with training rows to inspect residual errors by subgroup.`,
    codeLanguage: 'python',
    codeSnippet: `from sklearn.model_selection import GroupKFold
import numpy as np

gkf = GroupKFold(n_splits=5)
oof = np.zeros(len(y))

for fold, (tr_idx, va_idx) in enumerate(gkf.split(X, y, groups=student_ids)):
    model.fit(X.iloc[tr_idx], y.iloc[tr_idx])
    oof[va_idx] = model.predict_proba(X.iloc[va_idx])[:, 1]`,
    externalUrl: 'https://scikit-learn.org/stable/modules/cross_validation.html',
    attachments: [],
    quiz: [
      {
        id: 'q-ml-1',
        question: 'A dataset has 12 monthly records per student. You want to predict dropout for unseen students. Which split prevents leakage?',
        options: ['Random KFold', 'GroupKFold grouped by student_id', 'LeaveOneOut', 'ShuffleSplit'],
        correctIndex: 1,
        explanation: 'GroupKFold ensures all records for a given student stay strictly in train or strictly in validation.',
      },
    ],
    authorId: 'faculty-henri-02',
    createdAt: NOW - 23 * DAY,
    updatedAt: NOW - 2 * DAY,
  },
  {
    id: 'lesson-ml-02',
    courseId: 'course-ml-systems',
    order: 2,
    title: 'Gradient Boosted Trees: Regularization & Early Stopping',
    summary: 'Video lecture & parameter reference for LightGBM / XGBoost depth, leaf weights, and shrinkage.',
    durationMinutes: 40,
    mediaType: 'video',
    videoUrl: 'https://www.youtube.com/embed/OtD8wVaFm6E',
    markdownContent: `## Tuning GBDTs Without Overfitting

Start with a conservative learning rate (\`0.03–0.05\`) and tune structural complexity first:
- \`num_leaves\` / \`max_depth\`: Controls interaction order.
- \`min_child_samples\`: Guards against sparse high-variance leaves.
- \`colsample_bytree\` & \`subsample\`: Injects feature/row diversity across boosting rounds.`,
    attachments: [],
    quiz: [],
    authorId: 'faculty-henri-02',
    createdAt: NOW - 21 * DAY,
    updatedAt: NOW - 1 * DAY,
  },
  {
    id: 'lesson-ml-03',
    courseId: 'course-ml-systems',
    order: 3,
    title: 'Probability Calibration & Production Drift Monitors',
    summary: 'Brier score, isotonic vs Platt scaling, and Population Stability Index (PSI) thresholds.',
    durationMinutes: 28,
    mediaType: 'document',
    markdownContent: `## Beyond Ranking Metrics (ROC-AUC)

High ROC-AUC only verifies ordering—not that predicted \`0.80\` probabilities occur 80% of the time. Use **Reliability Diagrams** and **Expected Calibration Error (ECE)** whenever probabilities feed downstream thresholds or cost matrices.`,
    externalUrl: 'https://scikit-learn.org/stable/modules/calibration.html',
    attachments: [
      {
        id: 'att-ml-03',
        fileName: 'Calibration_and_PSI_Reference.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 612_000,
        storageUrl: 'https://scikit-learn.org/stable/modules/calibration.html',
        mediaType: 'document',
      },
    ],
    quiz: [
      {
        id: 'q-ml-2',
        question: 'Which metric directly evaluates how close predicted probabilities are to true observed frequencies?',
        options: ['Brier Score / Log-Loss', 'R-Squared', 'F1 Macro', 'Silhouette Score'],
        correctIndex: 0,
        explanation: 'Proper scoring rules like Brier Score and Log-Loss penalize miscalibrated probability estimates.',
      },
    ],
    authorId: 'faculty-henri-02',
    createdAt: NOW - 19 * DAY,
    updatedAt: NOW - 1 * DAY,
  },

  // Course 3: Distributed SQL
  {
    id: 'lesson-sql-01',
    courseId: 'course-distributed-sql',
    order: 1,
    title: 'Columnar Storage, Row Groups & Predicate Pushdown',
    summary: 'How Parquet min/max zone maps skip 95% of disk I/O during analytical scans.',
    durationMinutes: 42,
    mediaType: 'markdown',
    markdownContent: `## Row-Oriented OLTP vs Columnar OLAP

Analytical queries typically read 3–5 columns across millions of rows. Storing values contiguously by column unlocks:
- **Dictionary & RLE compression** (often 5x–10x smaller on disk).
- **Projection pushdown**: Never read unreferenced columns.
- **Predicate pushdown**: Skip entire Parquet row groups when \`min > filter\` or \`max < filter\`.`,
    codeLanguage: 'sql',
    codeSnippet: `-- Analytical session rollup using window functions + partition pruning
SELECT
  course_id,
  week_key,
  SUM(active_minutes) AS cohort_minutes,
  ROUND(
    100.0 * SUM(active_minutes) /
    SUM(SUM(active_minutes)) OVER (PARTITION BY week_key),
    2
  ) AS share_pct
FROM presence_logs_parquet
WHERE week_key >= '2026-W48'
GROUP BY course_id, week_key
ORDER BY week_key DESC, cohort_minutes DESC;`,
    externalUrl: 'https://parquet.apache.org/docs/file-format/',
    attachments: [],
    quiz: [
      {
        id: 'q-sql-1',
        question: 'What metadata allows a Parquet reader to skip an entire row group before decompressing pages?',
        options: ['Column min/max statistics (zone maps)', 'Primary key foreign constraints', 'JSON schema comments', 'Client-side LIMIT clauses'],
        correctIndex: 0,
        explanation: 'Parquet footers record per-row-group column min/max bounds so non-matching blocks are skipped completely.',
      },
    ],
    authorId: 'faculty-tariq-03',
    createdAt: NOW - 17 * DAY,
    updatedAt: NOW - 3 * DAY,
  },
  {
    id: 'lesson-sql-02',
    courseId: 'course-distributed-sql',
    order: 2,
    title: 'Reading EXPLAIN ANALYZE Plans & Hash Join Spillover',
    summary: 'Diagnosing broadcast vs shuffle joins and eliminating accidental Cartesian products.',
    durationMinutes: 38,
    mediaType: 'link',
    markdownContent: `## Query Plan Triage Checklist

When an analytical query slows down unexpectedly, inspect the physical plan from the leaves upward:
1. Check **estimated rows vs actual rows** (stale table statistics cause wrong join algorithms).
2. Watch for **external merge sort / hash spill to disk**.
3. Ensure partition keys appear directly on columns (never wrap partition columns in functions like \`DATE_TRUNC(col)\` if it disables pruning).`,
    externalUrl: 'https://duckdb.org/docs/guides/performance/how_to_tune_workloads.html',
    attachments: [],
    quiz: [],
    authorId: 'faculty-tariq-03',
    createdAt: NOW - 15 * DAY,
    updatedAt: NOW - 2 * DAY,
  },
  {
    id: 'lesson-sql-03',
    courseId: 'course-distributed-sql',
    order: 3,
    title: 'Window Functions for Cohort Retention & Rolling Metrics',
    summary: 'Frame clauses (ROWS BETWEEN vs RANGE BETWEEN), LEAD/LAG, and gap-and-island detection.',
    durationMinutes: 30,
    mediaType: 'markdown',
    markdownContent: `## Mastering SQL Window Frames

Window functions compute aggregates without collapsing rows. Always specify explicit frame bounds when computing rolling averages so ties in the \`ORDER BY\` key behave deterministically.`,
    codeLanguage: 'sql',
    codeSnippet: `SELECT
  user_id,
  study_date,
  minutes,
  AVG(minutes) OVER (
    PARTITION BY user_id
    ORDER BY study_date
    ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
  ) AS rolling_7d_avg
FROM daily_study_totals;`,
    attachments: [],
    quiz: [],
    authorId: 'faculty-tariq-03',
    createdAt: NOW - 14 * DAY,
    updatedAt: NOW - 1 * DAY,
  },

  // Course 4: Applied NLP
  {
    id: 'lesson-nlp-01',
    courseId: 'course-applied-nlp',
    order: 1,
    title: 'Strong Lexical Baselines: TF-IDF & Logistic Regression',
    summary: 'Why every NLP project starts with a fast, interpretable n-gram baseline before transformers.',
    durationMinutes: 24,
    mediaType: 'markdown',
    markdownContent: `## Baseline First, Complexity Second

Before fine-tuning a 100M+ parameter encoder, establish a sub-second TF-IDF + regularized linear model baseline. It catches label noise immediately and sets an honest bar for deep models to beat.`,
    codeLanguage: 'python',
    codeSnippet: `from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

baseline = make_pipeline(
    TfidfVectorizer(ngram_range=(1, 2), min_df=3, sublinear_tf=True),
    LogisticRegression(C=2.0, max_iter=1000)
)`,
    externalUrl: 'https://web.stanford.edu/~jurafsky/slp3/',
    attachments: [],
    quiz: [
      {
        id: 'q-nlp-1',
        question: 'What does setting sublinear_tf=True do in TfidfVectorizer?',
        options: [
          'Replaces raw term frequency tf with 1 + log(tf) to dampen very frequent terms',
          'Removes all punctuation tokens',
          'Truncates documents to 128 tokens',
          'Switches cosine similarity to Euclidean distance',
        ],
        correctIndex: 0,
        explanation: 'Logarithmic scaling prevents a word appearing 20 times from having 20x the weight of appearing once.',
      },
    ],
    authorId: 'faculty-claire-01',
    createdAt: NOW - 11 * DAY,
    updatedAt: NOW - 2 * DAY,
  },
  {
    id: 'lesson-nlp-02',
    courseId: 'course-applied-nlp',
    order: 2,
    title: 'Scaled Dot-Product Attention & Context Geometry',
    summary: 'Visualizing Q/K/V projections, scaling by sqrt(d_k), and multi-head specialization.',
    durationMinutes: 35,
    mediaType: 'video',
    videoUrl: 'https://www.youtube.com/embed/eMlx5fFNoYc',
    markdownContent: `## Why Divide by $\\sqrt{d_k}$?

When query and key vectors have dimension $d_k$, their dot product variance grows linearly with $d_k$. Dividing by $\\sqrt{d_k}$ restores unit variance so \`softmax\` does not saturate into vanishing gradients.`,
    attachments: [],
    quiz: [],
    authorId: 'faculty-claire-01',
    createdAt: NOW - 9 * DAY,
    updatedAt: NOW - 1 * DAY,
  },
  {
    id: 'lesson-nlp-03',
    courseId: 'course-applied-nlp',
    order: 3,
    title: 'Evaluating Retrieval & Classification Benchmarks',
    summary: 'MRR@10, nDCG, macro-F1, and paired bootstrap significance testing.',
    durationMinutes: 26,
    mediaType: 'document',
    markdownContent: `## Rigorous Benchmark Reporting

Always report confidence intervals or paired bootstrap p-values alongside headline test scores—especially on evaluation sets smaller than 2,000 examples.`,
    externalUrl: 'https://huggingface.co/learn/nlp-course/chapter1/1',
    attachments: [],
    quiz: [],
    authorId: 'faculty-claire-01',
    createdAt: NOW - 7 * DAY,
    updatedAt: NOW - 1 * DAY,
  },
];

export const SEED_POSTS: ForumPost[] = [
  {
    id: 'post-py-01',
    courseId: 'course-python-ds',
    authorId: 'faculty-claire-01',
    authorName: 'Dr. Claire Laurent',
    authorRole: 'teacher',
    title: 'TP 01 Submission Guidelines & Benchmark Dataset Mirror',
    body: 'Welcome to c/python-data-science! Please submit your vectorized NumPy notebook and timing table before Friday 20:00. Remember to attach your exported .py module or PDF summary inside the thread if you want peer code review.',
    flair: 'Announcement',
    pinned: true,
    hasVerifiedAnswer: false,
    voteScore: 34,
    replyCount: 2,
    createdAt: NOW - 6 * DAY,
    updatedAt: NOW - 2 * DAY,
  },
  {
    id: 'post-py-02',
    courseId: 'course-python-ds',
    authorId: 'demo-student-01',
    authorName: 'Nadia Benjelloun',
    authorRole: 'student',
    title: 'Why does float32 standardization diverge slightly from float64 on wide matrices?',
    body: 'When I ran np.allclose(out_loop, out_vec, atol=1e-6) on 100k rows in float32, I got a max diff of 2.4e-5. Is that expected due to summation order in mean/std?',
    flair: 'Question',
    pinned: false,
    hasVerifiedAnswer: true,
    voteScore: 19,
    replyCount: 2,
    createdAt: NOW - 3 * DAY,
    updatedAt: NOW - 1 * DAY,
  },
  {
    id: 'post-py-03',
    courseId: 'course-python-ds',
    authorId: 'demo-student-02',
    authorName: 'Lucas Mercier',
    authorRole: 'student',
    title: 'Curated Cheatsheet: Pandas Method Chaining (.assign + .pipe) Patterns',
    body: 'Compiled the cleanest functional chaining patterns from Lecture 2 so we avoid SettingWithCopyWarning completely during EDA. Happy to expand this with Polars equivalents if folks are interested.',
    flair: 'Resource',
    pinned: false,
    hasVerifiedAnswer: false,
    voteScore: 27,
    replyCount: 1,
    createdAt: NOW - 2 * DAY,
    updatedAt: NOW - 12 * HOUR,
  },
  {
    id: 'post-py-04',
    courseId: 'course-python-ds',
    authorId: 'demo-student-03',
    authorName: 'Youssef El Amrani',
    authorRole: 'student',
    title: 'Handling high-cardinality zip codes inside ColumnTransformer without OOM?',
    body: 'OneHotEncoder explodes to 42k sparse columns on TP 02. Should we set min_frequency=25 or switch to TargetEncoder inside the pipeline?',
    flair: 'TP / Assignment',
    pinned: false,
    hasVerifiedAnswer: false,
    voteScore: 8,
    replyCount: 0,
    createdAt: NOW - 9 * HOUR,
    updatedAt: NOW - 9 * HOUR,
  },
  {
    id: 'post-ml-01',
    courseId: 'course-ml-systems',
    authorId: 'faculty-henri-02',
    authorName: 'Prof. Henri Moreau',
    authorRole: 'teacher',
    title: 'Lab 02 Rubric: GroupKFold vs TimeSeriesSplit Trade-off Report',
    body: 'For this week’s TP, compare OOF Log-Loss across both splitting schemes and document why naive KFold overestimates ROC-AUC by +0.06 on the cohort churn dataset.',
    flair: 'TP / Assignment',
    pinned: true,
    hasVerifiedAnswer: false,
    voteScore: 21,
    replyCount: 1,
    createdAt: NOW - 4 * DAY,
    updatedAt: NOW - 1 * DAY,
  },
  {
    id: 'post-sql-01',
    courseId: 'course-distributed-sql',
    authorId: 'demo-student-02',
    authorName: 'Lucas Mercier',
    authorRole: 'student',
    title: 'EXPLAIN ANALYZE still doing full scan even with Parquet partition on week_key',
    body: 'My query had WHERE SUBSTR(week_key, 1, 4) = \'2026\'. Switching to week_key >= \'2026-W01\' dropped scan time from 1.8s to 45ms. Posting here in case anyone hits the same sargability trap!',
    flair: 'Discussion',
    pinned: false,
    hasVerifiedAnswer: true,
    voteScore: 16,
    replyCount: 1,
    createdAt: NOW - 2 * DAY,
    updatedAt: NOW - 18 * HOUR,
  },
  {
    id: 'post-nlp-01',
    courseId: 'course-applied-nlp',
    authorId: 'demo-student-01',
    authorName: 'Nadia Benjelloun',
    authorRole: 'student',
    title: 'TF-IDF bigram baseline reached 0.884 macro-F1 before touching transformers',
    body: 'Adding character n-grams (3,5) alongside word bigrams gave a +2.1% boost on noisy student forum text. Sharing my config notes for anyone benchmarking Lab 1.',
    flair: 'Discussion',
    pinned: false,
    hasVerifiedAnswer: false,
    voteScore: 14,
    replyCount: 0,
    createdAt: NOW - 14 * HOUR,
    updatedAt: NOW - 14 * HOUR,
  },
];

export const SEED_REPLIES: ForumReply[] = [
  {
    id: 'reply-py-01',
    courseId: 'course-python-ds',
    postId: 'post-py-01',
    parentReplyId: '',
    authorId: 'demo-student-01',
    authorName: 'Nadia Benjelloun',
    authorRole: 'student',
    body: 'Thanks Dr. Laurent! Should we include the float32 vs float64 memory table in the markdown report as well?',
    voteScore: 5,
    isVerifiedAnswer: false,
    createdAt: NOW - 5 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  {
    id: 'reply-py-02',
    courseId: 'course-python-ds',
    postId: 'post-py-01',
    parentReplyId: 'reply-py-01',
    authorId: 'faculty-claire-01',
    authorName: 'Dr. Claire Laurent',
    authorRole: 'teacher',
    body: 'Yes! A compact 2-row comparison table with peak RSS and runtime in ms is ideal.',
    voteScore: 9,
    isVerifiedAnswer: false,
    createdAt: NOW - 5 * DAY + 2 * HOUR,
    updatedAt: NOW - 5 * DAY + 2 * HOUR,
  },
  {
    id: 'reply-py-03',
    courseId: 'course-python-ds',
    postId: 'post-py-02',
    parentReplyId: '',
    authorId: 'faculty-claire-01',
    authorName: 'Dr. Claire Laurent',
    authorRole: 'teacher',
    body: 'Exactly right. NumPy uses pairwise summation for float32 reductions, whereas a naive Python loop accumulates sequentially and suffers larger rounding drift. Pass `dtype=np.float64` inside `.mean(axis=0, dtype=np.float64)` if you need tighter parity before casting back to `float32`.',
    voteScore: 18,
    isVerifiedAnswer: true,
    createdAt: NOW - 2 * DAY - 4 * HOUR,
    updatedAt: NOW - 2 * DAY,
  },
  {
    id: 'reply-py-04',
    courseId: 'course-python-ds',
    postId: 'post-py-02',
    parentReplyId: 'reply-py-03',
    authorId: 'demo-student-01',
    authorName: 'Nadia Benjelloun',
    authorRole: 'student',
    body: 'Adding `dtype=np.float64` to the accumulator dropped the max discrepancy to 3.1e-7. Verified!',
    voteScore: 7,
    isVerifiedAnswer: false,
    createdAt: NOW - 2 * DAY,
    updatedAt: NOW - 2 * DAY,
  },
  {
    id: 'reply-py-05',
    courseId: 'course-python-ds',
    postId: 'post-py-03',
    parentReplyId: '',
    authorId: 'demo-student-03',
    authorName: 'Youssef El Amrani',
    authorRole: 'student',
    body: 'Super helpful—would love a short Polars `.lazy()` comparison section too!',
    voteScore: 6,
    isVerifiedAnswer: false,
    createdAt: NOW - 1 * DAY,
    updatedAt: NOW - 1 * DAY,
  },
  {
    id: 'reply-ml-01',
    courseId: 'course-ml-systems',
    postId: 'post-ml-01',
    parentReplyId: '',
    authorId: 'demo-student-01',
    authorName: 'Nadia Benjelloun',
    authorRole: 'student',
    body: 'Confirmed on my run: StratifiedKFold scored 0.912 AUC while GroupKFold dropped to 0.849—huge wake-up call on student-level leakage.',
    voteScore: 11,
    isVerifiedAnswer: false,
    createdAt: NOW - 2 * DAY,
    updatedAt: NOW - 2 * DAY,
  },
  {
    id: 'reply-sql-01',
    courseId: 'course-distributed-sql',
    postId: 'post-sql-01',
    parentReplyId: '',
    authorId: 'faculty-tariq-03',
    authorName: 'Prof. Tariq Benali',
    authorRole: 'teacher',
    body: 'Great catch—wrapping a partition column in `SUBSTR()` makes the predicate non-sargable, defeating Parquet zone maps. Always use direct range bounds (`>=` and `<`).',
    voteScore: 14,
    isVerifiedAnswer: true,
    createdAt: NOW - 18 * HOUR,
    updatedAt: NOW - 18 * HOUR,
  },
];

export const SEED_ENROLLMENTS: Enrollment[] = [
  {
    id: 'course-python-ds_demo-student-01',
    courseId: 'course-python-ds',
    userId: 'demo-student-01',
    completedLessonIds: ['lesson-py-01', 'lesson-py-02'],
    progressPercent: 50,
    lastLessonId: 'lesson-py-02',
    status: 'active',
    enrolledAt: NOW - 14 * DAY,
    updatedAt: NOW - 6 * HOUR,
  },
  {
    id: 'course-ml-systems_demo-student-01',
    courseId: 'course-ml-systems',
    userId: 'demo-student-01',
    completedLessonIds: ['lesson-ml-01'],
    progressPercent: 33,
    lastLessonId: 'lesson-ml-01',
    status: 'active',
    enrolledAt: NOW - 10 * DAY,
    updatedAt: NOW - 1 * DAY,
  },
  {
    id: 'course-applied-nlp_demo-student-01',
    courseId: 'course-applied-nlp',
    userId: 'demo-student-01',
    completedLessonIds: ['lesson-nlp-01', 'lesson-nlp-02', 'lesson-nlp-03'],
    progressPercent: 100,
    lastLessonId: 'lesson-nlp-03',
    status: 'completed',
    enrolledAt: NOW - 11 * DAY,
    updatedAt: NOW - 2 * DAY,
  },
  {
    id: 'course-distributed-sql_demo-student-02',
    courseId: 'course-distributed-sql',
    userId: 'demo-student-02',
    completedLessonIds: ['lesson-sql-01', 'lesson-sql-02'],
    progressPercent: 67,
    lastLessonId: 'lesson-sql-02',
    status: 'active',
    enrolledAt: NOW - 13 * DAY,
    updatedAt: NOW - 4 * HOUR,
  },
  {
    id: 'course-python-ds_demo-student-02',
    courseId: 'course-python-ds',
    userId: 'demo-student-02',
    completedLessonIds: ['lesson-py-01'],
    progressPercent: 25,
    lastLessonId: 'lesson-py-01',
    status: 'active',
    enrolledAt: NOW - 9 * DAY,
    updatedAt: NOW - 1 * DAY,
  },
];

export const SEED_WEEKS = ['2026-W51', '2026-W50', '2026-W49', '2026-W48'] as const;

export const SEED_PRESENCE_LOGS: PresenceLog[] = [
  // Nadia (demo-student-01) — rich evening & morning pattern across W50 & W51
  {
    id: 'pl-01',
    userId: 'demo-student-01',
    userName: 'Nadia Benjelloun',
    courseId: 'course-python-ds',
    courseTitle: 'Python for Data Science & Reproducible Pipelines',
    dayOfWeek: 'Mon',
    timeBlock: '08-12',
    weekKey: '2026-W51',
    minutes: 55,
    eventCount: 4,
    actionType: 'lesson_complete',
    createdAt: NOW - 1 * HOUR,
  },
  {
    id: 'pl-02',
    userId: 'demo-student-01',
    userName: 'Nadia Benjelloun',
    courseId: 'course-python-ds',
    courseTitle: 'Python for Data Science & Reproducible Pipelines',
    dayOfWeek: 'Tue',
    timeBlock: '16-20',
    weekKey: '2026-W50',
    minutes: 85,
    eventCount: 6,
    actionType: 'lesson_complete',
    createdAt: NOW - 5 * DAY,
  },
  {
    id: 'pl-03',
    userId: 'demo-student-01',
    userName: 'Nadia Benjelloun',
    courseId: 'course-python-ds',
    courseTitle: 'Python for Data Science & Reproducible Pipelines',
    dayOfWeek: 'Wed',
    timeBlock: '20-24',
    weekKey: '2026-W50',
    minutes: 65,
    eventCount: 5,
    actionType: 'forum_post',
    createdAt: NOW - 4 * DAY,
  },
  {
    id: 'pl-04',
    userId: 'demo-student-01',
    userName: 'Nadia Benjelloun',
    courseId: 'course-ml-systems',
    courseTitle: 'Machine Learning Systems & Model Evaluation',
    dayOfWeek: 'Thu',
    timeBlock: '16-20',
    weekKey: '2026-W50',
    minutes: 95,
    eventCount: 7,
    actionType: 'study_session',
    createdAt: NOW - 3 * DAY,
  },
  {
    id: 'pl-05',
    userId: 'demo-student-01',
    userName: 'Nadia Benjelloun',
    courseId: 'course-applied-nlp',
    courseTitle: 'Applied NLP, Attention & Evaluation Benchmarks',
    dayOfWeek: 'Fri',
    timeBlock: '12-16',
    weekKey: '2026-W50',
    minutes: 45,
    eventCount: 3,
    actionType: 'lesson_complete',
    createdAt: NOW - 2 * DAY,
  },
  {
    id: 'pl-06',
    userId: 'demo-student-01',
    userName: 'Nadia Benjelloun',
    courseId: 'course-applied-nlp',
    courseTitle: 'Applied NLP, Attention & Evaluation Benchmarks',
    dayOfWeek: 'Sat',
    timeBlock: '08-12',
    weekKey: '2026-W50',
    minutes: 70,
    eventCount: 4,
    actionType: 'study_session',
    createdAt: NOW - 2 * DAY,
  },
  {
    id: 'pl-07',
    userId: 'demo-student-01',
    userName: 'Nadia Benjelloun',
    courseId: 'course-python-ds',
    courseTitle: 'Python for Data Science & Reproducible Pipelines',
    dayOfWeek: 'Sun',
    timeBlock: '20-24',
    weekKey: '2026-W50',
    minutes: 40,
    eventCount: 3,
    actionType: 'forum_reply',
    createdAt: NOW - 1 * DAY,
  },
  {
    id: 'pl-08',
    userId: 'demo-student-01',
    userName: 'Nadia Benjelloun',
    courseId: 'course-ml-systems',
    courseTitle: 'Machine Learning Systems & Model Evaluation',
    dayOfWeek: 'Tue',
    timeBlock: '20-24',
    weekKey: '2026-W49',
    minutes: 75,
    eventCount: 5,
    actionType: 'lesson_view',
    createdAt: NOW - 11 * DAY,
  },
  // Lucas Mercier (demo-student-02)
  {
    id: 'pl-09',
    userId: 'demo-student-02',
    userName: 'Lucas Mercier',
    courseId: 'course-distributed-sql',
    courseTitle: 'Distributed SQL, Indexing & Analytical Warehouses',
    dayOfWeek: 'Mon',
    timeBlock: '16-20',
    weekKey: '2026-W51',
    minutes: 110,
    eventCount: 8,
    actionType: 'study_session',
    createdAt: NOW - 2 * HOUR,
  },
  {
    id: 'pl-10',
    userId: 'demo-student-02',
    userName: 'Lucas Mercier',
    courseId: 'course-python-ds',
    courseTitle: 'Python for Data Science & Reproducible Pipelines',
    dayOfWeek: 'Wed',
    timeBlock: '12-16',
    weekKey: '2026-W50',
    minutes: 60,
    eventCount: 4,
    actionType: 'forum_post',
    createdAt: NOW - 4 * DAY,
  },
  {
    id: 'pl-11',
    userId: 'demo-student-02',
    userName: 'Lucas Mercier',
    courseId: 'course-distributed-sql',
    courseTitle: 'Distributed SQL, Indexing & Analytical Warehouses',
    dayOfWeek: 'Thu',
    timeBlock: '20-24',
    weekKey: '2026-W50',
    minutes: 125,
    eventCount: 9,
    actionType: 'lesson_complete',
    createdAt: NOW - 3 * DAY,
  },
  {
    id: 'pl-12',
    userId: 'demo-student-02',
    userName: 'Lucas Mercier',
    courseId: 'course-ml-systems',
    courseTitle: 'Machine Learning Systems & Model Evaluation',
    dayOfWeek: 'Fri',
    timeBlock: '08-12',
    weekKey: '2026-W50',
    minutes: 50,
    eventCount: 3,
    actionType: 'lesson_view',
    createdAt: NOW - 2 * DAY,
  },
  {
    id: 'pl-13',
    userId: 'demo-student-02',
    userName: 'Lucas Mercier',
    courseId: 'course-distributed-sql',
    courseTitle: 'Distributed SQL, Indexing & Analytical Warehouses',
    dayOfWeek: 'Sun',
    timeBlock: '16-20',
    weekKey: '2026-W49',
    minutes: 80,
    eventCount: 5,
    actionType: 'study_session',
    createdAt: NOW - 8 * DAY,
  },
  // Youssef El Amrani (demo-student-03)
  {
    id: 'pl-14',
    userId: 'demo-student-03',
    userName: 'Youssef El Amrani',
    courseId: 'course-python-ds',
    courseTitle: 'Python for Data Science & Reproducible Pipelines',
    dayOfWeek: 'Mon',
    timeBlock: '12-16',
    weekKey: '2026-W51',
    minutes: 65,
    eventCount: 5,
    actionType: 'lesson_view',
    createdAt: NOW - 3 * HOUR,
  },
  {
    id: 'pl-15',
    userId: 'demo-student-03',
    userName: 'Youssef El Amrani',
    courseId: 'course-python-ds',
    courseTitle: 'Python for Data Science & Reproducible Pipelines',
    dayOfWeek: 'Tue',
    timeBlock: '08-12',
    weekKey: '2026-W50',
    minutes: 70,
    eventCount: 4,
    actionType: 'lesson_complete',
    createdAt: NOW - 5 * DAY,
  },
  {
    id: 'pl-16',
    userId: 'demo-student-03',
    userName: 'Youssef El Amrani',
    courseId: 'course-applied-nlp',
    courseTitle: 'Applied NLP, Attention & Evaluation Benchmarks',
    dayOfWeek: 'Thu',
    timeBlock: '12-16',
    weekKey: '2026-W50',
    minutes: 55,
    eventCount: 3,
    actionType: 'study_session',
    createdAt: NOW - 3 * DAY,
  },
  {
    id: 'pl-17',
    userId: 'demo-student-03',
    userName: 'Youssef El Amrani',
    courseId: 'course-ml-systems',
    courseTitle: 'Machine Learning Systems & Model Evaluation',
    dayOfWeek: 'Sat',
    timeBlock: '16-20',
    weekKey: '2026-W50',
    minutes: 90,
    eventCount: 6,
    actionType: 'lesson_complete',
    createdAt: NOW - 2 * DAY,
  },
  {
    id: 'pl-18',
    userId: 'demo-student-03',
    userName: 'Youssef El Amrani',
    courseId: 'course-python-ds',
    courseTitle: 'Python for Data Science & Reproducible Pipelines',
    dayOfWeek: 'Wed',
    timeBlock: '00-04',
    weekKey: '2026-W49',
    minutes: 35,
    eventCount: 2,
    actionType: 'forum_reply',
    createdAt: NOW - 10 * DAY,
  },
  // Extra cohort depth across W48–W50
  {
    id: 'pl-19',
    userId: 'demo-student-01',
    userName: 'Nadia Benjelloun',
    courseId: 'course-python-ds',
    courseTitle: 'Python for Data Science & Reproducible Pipelines',
    dayOfWeek: 'Mon',
    timeBlock: '16-20',
    weekKey: '2026-W49',
    minutes: 60,
    eventCount: 4,
    actionType: 'study_session',
    createdAt: NOW - 13 * DAY,
  },
  {
    id: 'pl-20',
    userId: 'demo-student-02',
    userName: 'Lucas Mercier',
    courseId: 'course-distributed-sql',
    courseTitle: 'Distributed SQL, Indexing & Analytical Warehouses',
    dayOfWeek: 'Fri',
    timeBlock: '20-24',
    weekKey: '2026-W48',
    minutes: 95,
    eventCount: 6,
    actionType: 'study_session',
    createdAt: NOW - 17 * DAY,
  },
];
