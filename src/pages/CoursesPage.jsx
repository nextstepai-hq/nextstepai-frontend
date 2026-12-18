import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Search, BookOpen, Clock, BarChart3, ArrowRight, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import { courseService } from '../services/courseApi';
import { EmptyState, PageContainer, PageIntro } from '../components/AppShell';
import Skeleton from '../components/Skeleton';
import CourseCover from '../components/art/CourseCover';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

const courseId = (course) => course?._id || course?.id;

const CourseCardSkeleton = () => (
  <div className="overflow-hidden rounded-[1.5rem] border border-[var(--border-soft)] bg-[var(--surface-elevated)]">
    <Skeleton className="aspect-[16/9] w-full rounded-none" />
    <div className="space-y-3 p-5">
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-2/3" />
      <Skeleton className="mt-4 h-9 w-full" />
    </div>
  </div>
);

const CoursesPage = () => {
  useDocumentMeta({
    title: 'Courses | NextStep AI',
    description: 'Browse industry-aligned courses to grow your skills.',
  });

  const reduceMotion = useReducedMotion();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('all');

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoading(true);
        const data = await courseService.getAllCourses();
        // The API may return either [...] or { data: [...] }
        setCourses(Array.isArray(data) ? data : (data?.data || []));
      } catch (error) {
        console.error('Error fetching courses:', error);
        toast.error('Failed to load courses. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, []);

  const categories = useMemo(() => {
    const set = new Set(courses.map((course) => course.category).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return courses.filter((course) => {
      if (category !== 'all' && course.category !== category) return false;
      if (!query) return true;
      return course.title?.toLowerCase().includes(query) || course.description?.toLowerCase().includes(query);
    });
  }, [courses, searchQuery, category]);

  return (
    <PageContainer>
      <PageIntro
        eyebrow="Course Hub"
        title="Learn the skills your next role needs"
        description="Master new skills with professional, industry-aligned courses."
      />

      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <label className="relative block w-full lg:max-w-md">
          <span className="sr-only">Search courses</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden="true" />
          <input
            type="search"
            placeholder="Search courses by title or keyword..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="input-field pl-12"
          />
        </label>

        {categories.length > 1 ? (
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by category">
            {['all', ...categories].map((item) => {
              const active = category === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  aria-pressed={active}
                  className={`relative min-h-10 shrink-0 rounded-full border px-4 text-sm font-bold transition-colors ${
                    active
                      ? 'border-transparent text-white'
                      : 'border-[var(--border-soft)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="course-category-pill"
                      className="absolute inset-0 rounded-full bg-[var(--brand-blue)]"
                      transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  ) : null}
                  <span className="relative">{item === 'all' ? 'All courses' : item}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading courses">
          {Array.from({ length: 6 }, (_, index) => <CourseCardSkeleton key={index} />)}
        </div>
      ) : filteredCourses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={courses.length === 0 ? 'No courses published yet' : 'No courses found'}
          description={courses.length === 0 ? 'New courses will appear here as soon as they are published.' : 'Try a different keyword or category.'}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredCourses.map((course, index) => (
            <motion.article
              key={courseId(course) || index}
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: Math.min(index, 8) * 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="group flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-[var(--border-soft)] bg-[var(--surface-elevated)] shadow-[var(--shadow-soft)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1.5 hover:shadow-[var(--shadow-card)] motion-reduce:hover:translate-y-0"
            >
              <Link to={`/course/${courseId(course)}`} tabIndex={-1} aria-hidden="true" className="relative block">
                <CourseCover course={course} className="aspect-[16/9]" />
                <span className="art-chip right-3 top-3">
                  <Tag size={12} style={{ color: 'var(--brand-blue)' }} aria-hidden="true" />
                  {course.category || 'General'}
                </span>
              </Link>

              <div className="flex flex-1 flex-col p-5">
                <h3 className="line-clamp-2 text-lg font-extrabold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--brand-blue)]">
                  <Link to={`/course/${courseId(course)}`}>{course.title}</Link>
                </h3>
                {course.description ? (
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--text-secondary)]">{course.description}</p>
                ) : null}

                <div className="mb-5 mt-4 flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-strong)] px-3 py-1.5">
                    <Clock size={13} aria-hidden="true" /> {course.duration_hours || 0} hrs
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-strong)] px-3 py-1.5">
                    <BarChart3 size={13} aria-hidden="true" /> {course.level || 'Beginner'}
                  </span>
                </div>

                <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-4">
                  <span className="text-lg font-extrabold" style={{ color: course.price > 0 ? 'var(--text-primary)' : 'var(--brand-green)' }}>
                    {course.price > 0 ? `$${course.price}` : 'Free'}
                  </span>
                  <Link
                    to={`/course/${courseId(course)}`}
                    className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[var(--brand-blue)] transition-colors hover:text-[var(--brand-orange)]"
                  >
                    View course
                    <ArrowRight size={16} className="transition-transform group-hover:translate-x-1 motion-reduce:transform-none" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </PageContainer>
  );
};

export default CoursesPage;
