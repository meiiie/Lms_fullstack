import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

// API Response interfaces
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  timestamp: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiError {
  success: false;
  error: string;
  timestamp: string;
}

// Auth interfaces
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
  studentId?: string;
  department?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
  expiresIn: number;
}

export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'TEACHER' | 'STUDENT';
  enabled: boolean;
  department?: string;
  studentId?: string;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
}

// Course interfaces
export interface Course {
  id: string;
  code: string;
  title: string;
  description: string;
  status: 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED';
  teacher: User;
  enrolledStudents?: User[];
  sections?: Section[];
  assignments?: Assignment[];
  createdAt: string;
  updatedAt: string;
}

export interface CourseSummary {
  id: string;
  code: string;
  title: string;
  description: string;
  status: string;
  teacherName: string;
  enrolledCount: number;
  createdAt: string;
}

export interface CreateCourseRequest {
  code: string;
  title: string;
  description: string;
}

export interface UpdateCourseRequest {
  title?: string;
  description?: string;
}

// Section interfaces
export interface Section {
  id: string;
  courseId: string;
  title: string;
  description: string;
  orderIndex: number;
  lessons?: Lesson[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateSectionRequest {
  courseId: string;
  title: string;
  description: string;
  orderIndex: number;
}

export interface UpdateSectionRequest {
  title?: string;
  description?: string;
  orderIndex?: number;
}

// Lesson interfaces
export interface Lesson {
  id: string;
  sectionId: string;
  title: string;
  content: string;
  description: string;
  videoUrl?: string;
  durationMinutes?: number;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLessonRequest {
  sectionId: string;
  title: string;
  content: string;
  description: string;
  videoUrl?: string;
  durationMinutes?: number;
  orderIndex: number;
}

export interface UpdateLessonRequest {
  title?: string;
  content?: string;
  description?: string;
  videoUrl?: string;
  durationMinutes?: number;
  orderIndex?: number;
}

// Assignment interfaces
export interface Assignment {
  id: string;
  courseId: string;
  title: string;
  description: string;
  instructions: string;
  dueDate: string;
  maxScore: number;
  submissions?: AssignmentSubmission[];
  createdAt: string;
  updatedAt: string;
}

export interface AssignmentSummary {
  id: string;
  courseId: string;
  title: string;
  description: string;
  dueDate: string;
  maxScore: number;
  submissionCount: number;
  createdAt: string;
}

export interface CreateAssignmentRequest {
  courseId: string;
  title: string;
  description: string;
  instructions: string;
  dueDate: string;
  maxScore: number;
}

export interface UpdateAssignmentRequest {
  title?: string;
  description?: string;
  instructions?: string;
  dueDate?: string;
  maxScore?: number;
}

// Submission interfaces
export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  student: User;
  content: string;
  attachmentUrl?: string;
  score?: number;
  feedback?: string;
  status: 'SUBMITTED' | 'GRADED' | 'LATE_SUBMISSION';
  submittedAt: string;
  gradedAt?: string;
  gradedBy?: User;
}

export interface CreateSubmissionRequest {
  assignmentId: string;
  content: string;
  attachmentUrl?: string;
}

export interface GradeSubmissionRequest {
  score: number;
  feedback: string;
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl || 'http://localhost:8088/api/v1';

  // Generic HTTP methods
  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'An unknown error occurred';

    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = error.error.message;
    } else {
      // Server-side error
      if (error.error && typeof error.error === 'object') {
        const apiError = error.error as ApiError;
        errorMessage = apiError.error || errorMessage;
      } else if (error.error && typeof error.error === 'string') {
        errorMessage = error.error;
      } else {
        errorMessage = `Error Code: ${error.status}\nMessage: ${error.message}`;
      }
    }

    console.error('API Error:', error);
    return throwError(() => new Error(errorMessage));
  }

  private createParams(params?: Record<string, any>): HttpParams {
    let httpParams = new HttpParams();
    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key] !== null && params[key] !== undefined) {
          httpParams = httpParams.set(key, params[key].toString());
        }
      });
    }
    return httpParams;
  }

  // AUTHENTICATION APIs
  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/login`, credentials)
      .pipe(
        catchError(this.handleError)
      );
  }

  register(userData: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/register`, userData)
      .pipe(
        catchError(this.handleError)
      );
  }

  refreshToken(refreshToken: string): Observable<AuthResponse> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.baseUrl}/auth/refresh`, { refreshToken })
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Token refresh failed');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  getCurrentUser(): Observable<User> {
    return this.http.get<ApiResponse<User>>(`${this.baseUrl}/auth/me`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get user info');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  updateProfile(profileData: Partial<User>): Observable<User> {
    return this.http.put<ApiResponse<User>>(`${this.baseUrl}/auth/profile`, profileData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to update profile');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  changePassword(passwordData: { currentPassword: string; newPassword: string }): Observable<void> {
    return this.http.put<ApiResponse<void>>(`${this.baseUrl}/auth/password`, passwordData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to change password');
          }
        }),
        catchError(this.handleError)
      );
  }

  // COURSE APIs
  getCourses(params?: { page?: number; limit?: number; status?: string }): Observable<{ courses: CourseSummary[]; pagination: any }> {
    const httpParams = this.createParams(params);
    return this.http.get<ApiResponse<CourseSummary[]>>(`${this.baseUrl}/courses`, { params: httpParams })
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get courses');
          }
          return {
            courses: response.data || [],
            pagination: response.pagination
          };
        }),
        catchError(this.handleError)
      );
  }

  getMyCourses(): Observable<Course[]> {
    return this.http.get<ApiResponse<Course[]>>(`${this.baseUrl}/courses/my-courses`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get my courses');
          }
          return response.data || [];
        }),
        catchError(this.handleError)
      );
  }

  getEnrolledCourses(): Observable<Course[]> {
    return this.http.get<ApiResponse<Course[]>>(`${this.baseUrl}/courses/enrolled-courses`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get enrolled courses');
          }
          return response.data || [];
        }),
        catchError(this.handleError)
      );
  }

  getCourseById(courseId: string): Observable<Course> {
    return this.http.get<ApiResponse<Course>>(`${this.baseUrl}/courses/${courseId}`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get course details');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  createCourse(courseData: CreateCourseRequest): Observable<Course> {
    return this.http.post<ApiResponse<Course>>(`${this.baseUrl}/courses`, courseData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to create course');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  updateCourse(courseId: string, courseData: UpdateCourseRequest): Observable<Course> {
    return this.http.put<ApiResponse<Course>>(`${this.baseUrl}/courses/${courseId}`, courseData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to update course');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  publishCourse(courseId: string): Observable<Course> {
    return this.http.patch<ApiResponse<Course>>(`${this.baseUrl}/courses/${courseId}/publish`, {})
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to publish course');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  deleteCourse(courseId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.baseUrl}/courses/${courseId}`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to delete course');
          }
        }),
        catchError(this.handleError)
      );
  }

  enrollCourse(courseId: string): Observable<void> {
    return this.http.post<ApiResponse<void>>(`${this.baseUrl}/courses/${courseId}/enroll`, {})
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to enroll in course');
          }
        }),
        catchError(this.handleError)
      );
  }

  getCourseContent(courseId: string): Observable<{ sections: Section[]; assignments: Assignment[] }> {
    return this.http.get<ApiResponse<{ sections: Section[]; assignments: Assignment[] }>>(`${this.baseUrl}/courses/${courseId}/content`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get course content');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  // SECTION APIs
  createSection(sectionData: CreateSectionRequest): Observable<Section> {
    return this.http.post<ApiResponse<Section>>(`${this.baseUrl}/sections`, sectionData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to create section');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  updateSection(sectionId: string, sectionData: UpdateSectionRequest): Observable<Section> {
    return this.http.put<ApiResponse<Section>>(`${this.baseUrl}/sections/${sectionId}`, sectionData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to update section');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  deleteSection(sectionId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.baseUrl}/sections/${sectionId}`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to delete section');
          }
        }),
        catchError(this.handleError)
      );
  }

  // LESSON APIs
  createLesson(lessonData: CreateLessonRequest): Observable<Lesson> {
    return this.http.post<ApiResponse<Lesson>>(`${this.baseUrl}/lessons`, lessonData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to create lesson');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  updateLesson(lessonId: string, lessonData: UpdateLessonRequest): Observable<Lesson> {
    return this.http.put<ApiResponse<Lesson>>(`${this.baseUrl}/lessons/${lessonId}`, lessonData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to update lesson');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  deleteLesson(lessonId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.baseUrl}/lessons/${lessonId}`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to delete lesson');
          }
        }),
        catchError(this.handleError)
      );
  }

  getLessonById(lessonId: string): Observable<Lesson> {
    return this.http.get<ApiResponse<Lesson>>(`${this.baseUrl}/lessons/${lessonId}`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get lesson details');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  // ASSIGNMENT APIs
  getAssignmentsByCourse(courseId: string): Observable<Assignment[]> {
    return this.http.get<ApiResponse<Assignment[]>>(`${this.baseUrl}/assignments/courses/${courseId}/assignments`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get assignments');
          }
          return response.data || [];
        }),
        catchError(this.handleError)
      );
  }

  createAssignment(assignmentData: CreateAssignmentRequest): Observable<Assignment> {
    return this.http.post<ApiResponse<Assignment>>(`${this.baseUrl}/assignments`, assignmentData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to create assignment');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  getAssignmentById(assignmentId: string): Observable<Assignment> {
    return this.http.get<ApiResponse<Assignment>>(`${this.baseUrl}/assignments/${assignmentId}`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get assignment details');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  updateAssignment(assignmentId: string, assignmentData: UpdateAssignmentRequest): Observable<Assignment> {
    return this.http.put<ApiResponse<Assignment>>(`${this.baseUrl}/assignments/${assignmentId}`, assignmentData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to update assignment');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  deleteAssignment(assignmentId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.baseUrl}/assignments/${assignmentId}`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to delete assignment');
          }
        }),
        catchError(this.handleError)
      );
  }

  getAssignmentSubmissions(assignmentId: string): Observable<AssignmentSubmission[]> {
    return this.http.get<ApiResponse<AssignmentSubmission[]>>(`${this.baseUrl}/assignments/${assignmentId}/submissions`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get submissions');
          }
          return response.data || [];
        }),
        catchError(this.handleError)
      );
  }

  submitAssignment(submissionData: CreateSubmissionRequest): Observable<AssignmentSubmission> {
    return this.http.post<ApiResponse<AssignmentSubmission>>(`${this.baseUrl}/assignments/${submissionData.assignmentId}/submissions`, submissionData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to submit assignment');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  getMySubmission(assignmentId: string): Observable<AssignmentSubmission | null> {
    return this.http.get<ApiResponse<AssignmentSubmission>>(`${this.baseUrl}/assignments/${assignmentId}/my-submission`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get my submission');
          }
          return response.data || null;
        }),
        catchError(this.handleError)
      );
  }

  gradeSubmission(submissionId: string, gradeData: GradeSubmissionRequest): Observable<AssignmentSubmission> {
    return this.http.patch<ApiResponse<AssignmentSubmission>>(`${this.baseUrl}/submissions/${submissionId}/grade`, gradeData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to grade submission');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  // ADMIN APIs
  getPendingCourses(): Observable<Course[]> {
    return this.http.get<ApiResponse<Course[]>>(`${this.baseUrl}/admin/courses/pending`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get pending courses');
          }
          return response.data || [];
        }),
        catchError(this.handleError)
      );
  }

  approveCourse(courseId: string): Observable<Course> {
    return this.http.patch<ApiResponse<Course>>(`${this.baseUrl}/admin/courses/${courseId}/approve`, {})
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to approve course');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  rejectCourse(courseId: string, reason?: string): Observable<Course> {
    return this.http.patch<ApiResponse<Course>>(`${this.baseUrl}/admin/courses/${courseId}/reject`, { reason })
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to reject course');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  getAllCourses(): Observable<Course[]> {
    return this.http.get<ApiResponse<Course[]>>(`${this.baseUrl}/admin/courses/all`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get all courses');
          }
          return response.data || [];
        }),
        catchError(this.handleError)
      );
  }

  getAllUsers(): Observable<User[]> {
    return this.http.get<ApiResponse<User[]>>(`${this.baseUrl}/admin/users`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get users');
          }
          return response.data || [];
        }),
        catchError(this.handleError)
      );
  }

  getSystemAnalytics(): Observable<any> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/admin/analytics`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get analytics');
          }
          return response.data;
        }),
        catchError(this.handleError)
      );
  }

  // USER MANAGEMENT APIs (Admin only)
  getUsers(params?: { page?: number; limit?: number }): Observable<{ users: User[]; pagination: any }> {
    const httpParams = this.createParams(params);
    return this.http.get<ApiResponse<User[]>>(`${this.baseUrl}/users`, { params: httpParams })
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get users');
          }
          return {
            users: response.data || [],
            pagination: response.pagination
          };
        }),
        catchError(this.handleError)
      );
  }

  createUser(userData: RegisterRequest): Observable<User> {
    return this.http.post<ApiResponse<User>>(`${this.baseUrl}/users`, userData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to create user');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  getUserById(userId: string): Observable<User> {
    return this.http.get<ApiResponse<User>>(`${this.baseUrl}/users/${userId}`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to get user details');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  updateUser(userId: string, userData: Partial<User>): Observable<User> {
    return this.http.put<ApiResponse<User>>(`${this.baseUrl}/users/${userId}`, userData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to update user');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  deleteUser(userId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.baseUrl}/users/${userId}`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to delete user');
          }
        }),
        catchError(this.handleError)
      );
  }

  // FILE UPLOAD APIs
  uploadFile(file: File, type?: string): Observable<{ url: string; fileName: string; size: number }> {
    const formData = new FormData();
    formData.append('file', file);
    if (type) {
      formData.append('type', type);
    }

    return this.http.post<ApiResponse<{ url: string; fileName: string; size: number }>>(`${this.baseUrl}/files/upload`, formData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to upload file');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  generateSignedUrl(fileName: string, type: string): Observable<{ signedUrl: string; fileUrl: string }> {
    return this.http.post<ApiResponse<{ signedUrl: string; fileUrl: string }>>(`${this.baseUrl}/files/generate-signed-url`, { fileName, type })
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to generate signed URL');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  validateUpload(fileName: string, size: number, type: string): Observable<boolean> {
    return this.http.post<ApiResponse<boolean>>(`${this.baseUrl}/files/validate-upload`, { fileName, size, type })
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'File validation failed');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }

  deleteFile(fileUrl: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.baseUrl}/files/delete`, { body: { fileUrl } })
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Failed to delete file');
          }
        }),
        catchError(this.handleError)
      );
  }

  // HEALTH CHECK
  healthCheck(): Observable<{ status: string; timestamp: string }> {
    return this.http.get<ApiResponse<{ status: string; timestamp: string }>>(`${this.baseUrl}/health`)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.error || 'Health check failed');
          }
          return response.data!;
        }),
        catchError(this.handleError)
      );
  }
}