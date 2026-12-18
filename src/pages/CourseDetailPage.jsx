import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { PlayCircle, Clock, BookOpen, CheckCircle, ArrowLeft, MonitorPlay, BarChart3, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import { courseService } from '../services/courseApi';
import { LoadingScreen, PageContainer } from '../components/AppShell';
import CourseCover from '../components/art/CourseCover';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

const ease = [0.22, 1, 0.36, 1];

const CourseDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrolled, setEnrolled] = useState(false); // Simplified enrollment state (no enrollment API yet)

  useDocumentMeta({
    title: course?.title ? `${course.title} | NextStep AI` : 'Course | NextStep AI',
    description: course?.description || 'Course details and curriculum.',
  });

  useEffect(() => {
    const fetchCourseDetails = async () => {
      try {
        setLoading(true);
        const data = await courseService.getCourseById(id);
        setCourse(data.data?.data || data.data || data.course || data);
      } catch (error) {
        console.error('Error fetching course:', error);
        toast.error('Failed to load course details.');
        navigate('/courses');
      } finally {
        setLoading(false);
      }
    };
    fetchCourseDetails();
  }, [id, navigate]);

  const handleEnroll = () => {
    setEnrolled(true);
    toast.success(`Successfully enrolled in ${course.title}!`);
  };

  if (loading) {
    return <LoadingScreen label="Loading course..." />;
  }

  if (!course) return null;

  const lessons = Array.isArray(course.lessons) ? course.lessons : [];
  const reveal = (delay = 0) => (reduceMotion
    ? {}
    : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay, ease } });

  return (
    <PageContainer>
      <Link
        to="/courses"
        className="group mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[var(--text-secondary)] transition-colors hover:text-[var(--brand-blue)]"
      >
        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1 motion-reduce:transform-none" aria-hidden="true" />
        Back to courses
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <motion.div {...reveal(0)} className="space-y-4">
            {course.category ? (
              <span className="eyebrow inline-flex items-center gap-1.5">
                <Tag size={12} aria-hidden="true" /> {course.category}
              </span>
            ) : null}
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">{course.title}</h1>
            {course.description ? (
              <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">{course.description}</p>
            ) : null}
          </motion.div>

          <motion.section {...reveal(0.12)} className="glass-card" aria-labelledby="curriculum-heading">
            <h2 id="curriculum-heading" className="mb-5 flex items-center gap-2 text-xl font-extrabold sm:text-2xl">
              <MonitorPlay className="h-6 w-6 text-[var(--brand-blue)]" aria-hidden="true" />
              Course curriculum
              {lessons.length ? (
                <span className="ml-auto rounded-full bg-[var(--surface-strong)] px-3 py-1 text-xs font-bold text-[var(--text-secondary)]">
                  {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
                </span>
              ) : null}
            </h2>

            {lessons.length > 0 ? (
              <ol className="space-y-2">
                {lessons.map((lesson, idx) => (
                  <motion.li
                    key={lesson._id || idx}
                    initial={reduceMotion ? false : { opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.35, delay: 0.2 + Math.min(idx, 10) * 0.04, ease }}
                    className="flex items-start gap-4 rounded-2xl border border-transparent p-3 transition-colors hover:border-[var(--border-soft)] hover:bg-[var(--surface)] sm:p-4"
                  >
                    <span className="mt-0.5 shrink-0">
                      {enrolled ? (
                        <PlayCircle className="h-7 w-7 text-[var(--brand-blue)]" aria-hidden="true" />
                      ) : (
                        <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--border-strong)] text-xs font-extrabold text-[var(--text-secondary)]">
                          {idx + 1}
                        </span>
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-[var(--text-primary)]">{lesson.title}</h3>
                      {lesson.description ? (
                        <p className="mt-0.5 line-clamp-2 text-sm text-[var(--text-secondary)]">{lesson.description}</p>
                      ) : null}
                    </div>
                    {lesson.duration_minutes ? (
                      <span className="shrink-0 whitespace-nowrap pt-1 text-xs font-bold text-[var(--text-muted)]">
                        {lesson.duration_minutes} min
                      </span>
                    ) : null}
                  </motion.li>
                ))}
              </ol>
            ) : (
              <p className="py-8 text-center text-[var(--text-muted)]">Lessons are currently being added to this course.</p>
            )}
          </motion.section>
        </div>

        <motion.aside {...reveal(0.2)} className="lg:col-span-1">
          <div className="sticky top-24 overflow-hidden rounded-[1.75rem] border border-[var(--border-soft)] bg-[var(--surface-elevated)] shadow-[var(--shadow-card)]">
            <CourseCover course={course} className="aspect-video" />

            <div className="p-5 sm:p-6">
              <div className="mb-5 text-3xl font-extrabold" style={{ color: course.price > 0 ? 'var(--text-primary)' : 'var(--brand-green)' }}>
                {course.price > 0 ? `$${course.price}` : 'Free'}
              </div>

              {enrolled ? (
                <div
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border font-bold"
                  style={{ color: 'var(--brand-green)', borderColor: 'rgba(var(--brand-green-rgb), 0.45)', background: 'rgba(var(--brand-green-rgb), 0.12)' }}
                  role="status"
                >
                  <CheckCircle className="h-5 w-5" aria-hidden="true" />
                  Enrolled
                </div>
              ) : (
                <button type="button" onClick={handleEnroll} className="btn-primary w-full justify-center py-3.5 text-base">
                  Enroll now
                </button>
              )}

              <dl className="mt-6 space-y-3 text-sm">
                {[
                  { icon: Clock, label: 'Duration', value: `${course.duration_hours || 0} hours` },
                  { icon: BarChart3, label: 'Level', value: course.level || 'All levels' },
                  { icon: BookOpen, label: 'Lessons', value: lessons.length },
                  { icon: CheckCircle, label: 'Certificate', value: 'Included' },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-center justify-between gap-3 border-b border-[var(--border-soft)] pb-3 last:border-0 last:pb-0">
                    <dt className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <Icon className="h-4 w-4" aria-hidden="true" /> {label}
                    </dt>
                    <dd className="font-bold text-[var(--text-primary)]">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </motion.aside>
      </div>
    </PageContainer>
  );
};

export default CourseDetailPage;
