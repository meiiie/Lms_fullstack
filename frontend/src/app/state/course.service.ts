import { Injectable, signal, computed, inject } from '@angular/core';
import { lastValueFrom } from 'rxjs';
import { Course, CourseCategory, CourseLevel, Lesson, CourseProgress, FilterOptions, ExtendedCourse } from '../shared/types/course.types';
import { PaginatedResponse } from '../shared/types/common.types';
import { ApiService, Course as ApiCourse, CourseSummary } from '../shared/services/api.service';

@Injectable({
  providedIn: 'root'
})
export class CourseService {
  private _courses = signal<ExtendedCourse[]>([]);
  private _currentCourse = signal<Course | null>(null);
  private _lessons = signal<Lesson[]>([]);
  private _progress = signal<CourseProgress[]>([]);
  private _isLoading = signal<boolean>(false);
  private _error = signal<string | null>(null);

  // Readonly signals
  readonly courses = this._courses.asReadonly();
  readonly currentCourse = this._currentCourse.asReadonly();
  readonly lessons = this._lessons.asReadonly();
  readonly progress = this._progress.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly error = this._error.asReadonly();

  // Computed signals
  readonly publishedCourses = computed(() => 
    this._courses().filter(course => course.isPublished)
  );

  readonly coursesByCategory = computed(() => {
    const courses = this.publishedCourses();
    return courses.reduce((acc, course) => {
      if (!acc[course.category]) {
        acc[course.category] = [];
      }
      acc[course.category].push(course);
      return acc;
    }, {} as Record<string, ExtendedCourse[]>);
  });

  private apiService = inject(ApiService);

  constructor() {
    // Remove mock data initialization - will load from API
  }

  async getCourses(filters?: FilterOptions, page: number = 1, limit: number = 12): Promise<PaginatedResponse<ExtendedCourse>> {
    this._isLoading.set(true);
    this._error.set(null);

    try {
      const params: any = { page, limit };

      // Add status filter for public courses
      params.status = 'APPROVED';

      const response = await lastValueFrom(this.apiService.getCourses(params));

      // Convert API CourseSummary to ExtendedCourse format
      const extendedCourses: ExtendedCourse[] = (response.courses || []).map(course => this.convertToExtendedCourse(course));

      this._courses.set(extendedCourses);

      return {
        data: extendedCourses,
        pagination: response.pagination
      };
    } catch (error: any) {
      this._error.set(error.message || 'Không thể tải danh sách khóa học');
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  async getCourseById(id: string): Promise<ExtendedCourse | null> {
    this._isLoading.set(true);
    this._error.set(null);

    try {
      const course = await lastValueFrom(this.apiService.getCourseById(id));
      const extendedCourse = this.convertToExtendedCourse(course);
      this._currentCourse.set(extendedCourse);
      return extendedCourse;
    } catch (error: any) {
      this._error.set(error.message || 'Không thể tải thông tin khóa học');
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  async getLessonsByCourseId(courseId: string): Promise<Lesson[]> {
    this._isLoading.set(true);
    this._error.set(null);

    try {
      // Get course content which includes sections and assignments
      const content = await lastValueFrom(this.apiService.getCourseContent(courseId));

      // Convert sections to lessons (simplified)
      const lessons: Lesson[] = [];
      (content.sections || []).forEach((section: any) => {
        (section.lessons || []).forEach((lesson: any) => {
          lessons.push({
            id: lesson.id,
            courseId,
            title: lesson.title,
            duration: lesson.durationMinutes || 30,
            type: lesson.videoUrl ? 'video' : 'text',
            isCompleted: false
          });
        });
      });

      this._lessons.set(lessons);
      return lessons;
    } catch (error: any) {
      this._error.set(error.message || 'Không thể tải danh sách bài học');
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  async enrollInCourse(courseId: string, userId: string): Promise<void> {
    this._isLoading.set(true);
    this._error.set(null);

    try {
      await lastValueFrom(this.apiService.enrollCourse(courseId));

      // Update local progress state
      const existingProgress = this._progress().find((p: CourseProgress) => p.courseId === courseId && p.userId === userId);
      if (!existingProgress) {
        const newProgress: CourseProgress = {
          id: `progress-${courseId}-${userId}`,
          courseId,
          userId,
          completedLessons: [],
          totalLessons: 0,
          progressPercentage: 0,
          lastAccessed: new Date()
        };

        this._progress.update((progress: CourseProgress[]) => [...progress, newProgress]);
      }
    } catch (error: any) {
      this._error.set(error.message || 'Không thể đăng ký khóa học');
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  getCourseProgress(courseId: string, userId: string): CourseProgress | null {
    return this._progress().find((p: CourseProgress) => p.courseId === courseId && p.userId === userId) || null;
  }


  private convertToExtendedCourse(course: any): ExtendedCourse {
    return {
      id: course.id,
      title: course.title,
      description: course.description,
      shortDescription: course.description.substring(0, 100) + '...',
      thumbnail: 'https://via.placeholder.com/400x300/0288D1/FFFFFF?text=' + encodeURIComponent(course.title.substring(0, 20)),
      instructor: {
        id: course.teacher?.id || '1',
        name: course.teacher?.fullName || course.teacherName || 'Giảng viên',
        avatar: 'https://via.placeholder.com/150',
        title: 'Giảng viên',
        credentials: ['Kinh nghiệm giảng dạy'],
        experience: 5,
        rating: 4.5,
        studentsCount: 100
      },
      category: this.mapCourseCodeToCategory(course.code),
      level: 'beginner' as CourseLevel,
      duration: '30h',
      students: course.enrolledCount || 0,
      reviews: 0,
      price: 0,
      rating: 4.5,
      tags: [course.code],
      skills: ['Kỹ năng cơ bản'],
      prerequisites: [],
      certificate: {
        type: 'Professional',
        description: `Chứng chỉ ${course.title}`
      },
      curriculum: {
        modules: 5,
        lessons: 10,
        duration: '30 giờ'
      },
      studentsCount: course.enrolledCount || 0,
      lessonsCount: 10,
      isPublished: true
    };
  }

  private mapCourseCodeToCategory(code: string): CourseCategory {
    if (code.includes('ENGINEERING') || code.includes('TECH')) {
      return CourseCategory.MARINE_ENGINEERING;
    } else if (code.includes('NAV') || code.includes('SHIP')) {
      return CourseCategory.NAVIGATION;
    } else if (code.includes('PORT') || code.includes('LOGISTICS')) {
      return CourseCategory.PORT_MANAGEMENT;
    } else if (code.includes('SAFETY') || code.includes('SECURE')) {
      return CourseCategory.MARITIME_SAFETY;
    } else if (code.includes('LAW') || code.includes('LEGAL')) {
      return CourseCategory.MARITIME_LAW;
    } else {
      return CourseCategory.CERTIFICATES;
    }
  }
}
