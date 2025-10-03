# Learning Management System (LMS) Backend Analysis

## Tổng quan dự án

Đây là một hệ thống quản lý học tập (Learning Management System - LMS) được xây dựng bằng Spring Boot với PostgreSQL, cung cấp các chức năng quản lý khóa học, người dùng, bài tập và nội dung học tập.

## Kiến trúc tổng thể

### 1. Công nghệ sử dụng
- **Framework**: Spring Boot 3.x
- **Database**: PostgreSQL
- **ORM**: JPA/Hibernate
- **Migration**: Flyway
- **Authentication**: JWT (JSON Web Token)
- **Security**: Spring Security
- **Documentation**: OpenAPI/Swagger
- **Build Tool**: Maven

### 2. Kiến trúc phân lớp
```
Controller Layer (REST APIs)
    ↓
Service Layer (Business Logic)
    ↓
Repository Layer (Data Access)
    ↓
Entity Layer (Data Models)
    ↓
Database (PostgreSQL)
```

## Mô hình dữ liệu

### 1. User (Người dùng)
```java
@Entity
@Table(name = "users")
```
- **Thuộc tính chính**:
  - id: UUID (Primary Key)
  - username: String (unique)
  - email: String (unique)
  - password: String (encrypted)
  - fullName: String
  - role: Enum (ADMIN, TEACHER, STUDENT)
  - enabled: Boolean
  - createdAt, updatedAt: Timestamp

- **Quan hệ**:
  - One-to-Many với Course (teacher)
  - Many-to-Many với Course (enrolled students)

### 2. Course (Khóa học)
```java
@Entity
@Table(name = "courses")
```
- **Thuộc tính chính**:
  - id: UUID
  - code: String (unique)
  - title: String
  - description: Text
  - status: Enum (DRAFT, PENDING, APPROVED, REJECTED)
  - teacher: User
  - enrolledStudents: Set<User>
  - sections: Set<Section>
  - assignments: Set<Assignment>

- **Luồng trạng thái khóa học**:
  ```
  DRAFT → PENDING → APPROVED/REJECTED
  ```

### 3. Section (Chương/Phần)
```java
@Entity
@Table(name = "sections")
```
- **Thuộc tính chính**:
  - id: UUID
  - course: Course
  - title: String
  - description: Text
  - orderIndex: Integer
  - lessons: List<Lesson>

### 4. Lesson (Bài học)
```java
@Entity
@Table(name = "lessons")
```
- **Thuộc tính chính**:
  - id: UUID
  - section: Section
  - title: String
  - content: Text
  - description: Text
  - videoUrl: String
  - durationMinutes: Integer
  - orderIndex: Integer

### 5. Assignment (Bài tập)
```java
@Entity
@Table(name = "assignments")
```
- **Thuộc tính chính**:
  - id: UUID
  - course: Course
  - title: String
  - description: Text
  - instructions: Text
  - dueDate: LocalDateTime
  - maxScore: BigDecimal
  - submissions: List<Submission>

### 6. Submission (Bài nộp)
```java
@Entity
@Table(name = "submissions")
```
- **Thuộc tính chính**:
  - id: UUID
  - assignment: Assignment
  - student: User
  - content: Text
  - fileUrl: String
  - submittedAt: Instant
  - score: BigDecimal
  - feedback: Text
  - gradedAt: Instant
  - gradedBy: User

### 7. AssignmentSubmission (Bài nộp bài tập)
```java
@Entity
@Table(name = "assignment_submissions")
```
- **Thuộc tính chính**:
  - id: UUID
  - assignment: Assignment
  - student: User
  - content: Text
  - attachmentUrl: String
  - score: BigDecimal
  - feedback: Text
  - status: Enum (SUBMITTED, GRADED, LATE_SUBMISSION)
  - submittedAt, gradedAt: LocalDateTime

## API Endpoints và Luồng xử lý

### 1. Authentication APIs (`/api/v1/auth`)
- **POST /register**: Đăng ký tài khoản mới
- **POST /login**: Đăng nhập và nhận JWT token
- **POST /refresh**: Làm mới access token
- **GET /me**: Lấy thông tin người dùng hiện tại
- **PUT /profile**: Cập nhật thông tin cá nhân
- **PUT /password**: Thay đổi mật khẩu

**Luồng đăng nhập**:
```
Client → POST /login → AuthenticationService.authenticate()
    ↓
Validate credentials → Generate JWT tokens → Return tokens
```

### 2. Course Management APIs (`/api/v1/courses`)
- **GET /**: Lấy danh sách khóa học công khai (APPROVED)
- **POST /**: Tạo khóa học mới (TEACHER only)
- **GET /my-courses**: Lấy khóa học của giảng viên
- **GET /enrolled-courses**: Lấy khóa học đã đăng ký (STUDENT)
- **GET /{courseId}**: Chi tiết khóa học
- **PUT /{courseId}**: Cập nhật khóa học
- **PATCH /{courseId}/publish**: Gửi duyệt khóa học
- **DELETE /{courseId}**: Xóa khóa học
- **POST /{courseId}/enroll**: Đăng ký khóa học
- **GET /{courseId}/content**: Lấy nội dung khóa học

**Luồng tạo khóa học**:
```
TEACHER → POST /courses → CourseService.createCourse()
    ↓
Validate teacher → Create DRAFT course → Return course details
```

**Luồng duyệt khóa học**:
```
TEACHER → PATCH /courses/{id}/publish → CourseService.submitForApproval()
    ↓
Change status to PENDING → Admin reviews

ADMIN → PATCH /admin/courses/{id}/approve → AdminService.approveCourse()
    ↓
Change status to APPROVED → Course becomes available for enrollment
```

### 3. Content Management APIs
#### Sections (`/api/v1/sections`)
- **POST /**: Tạo section mới
- **PUT /{sectionId}**: Cập nhật section
- **DELETE /{sectionId}**: Xóa section

#### Lessons (`/api/v1/lessons`)
- **POST /**: Tạo bài học mới
- **PUT /{lessonId}**: Cập nhật bài học
- **DELETE /{lessonId}**: Xóa bài học
- **GET /{lessonId}**: Lấy chi tiết bài học

### 4. Assignment Management APIs (`/api/v1/assignments`)
- **GET /courses/{courseId}/assignments**: Lấy bài tập của khóa học
- **POST /courses/{courseId}/assignments**: Tạo bài tập mới
- **GET /assignments/{assignmentId}**: Chi tiết bài tập
- **PUT /assignments/{assignmentId}**: Cập nhật bài tập
- **DELETE /assignments/{assignmentId}**: Xóa bài tập
- **GET /assignments/{assignmentId}/submissions**: Lấy bài nộp (TEACHER)
- **POST /assignments/{assignmentId}/submissions**: Nộp bài tập (STUDENT)
- **GET /assignments/{assignmentId}/my-submission**: Bài nộp của tôi
- **PATCH /submissions/{submissionId}/grade**: Chấm điểm bài nộp

**Luồng nộp bài tập**:
```
STUDENT → POST /assignments/{id}/submissions → AssignmentService.submitAssignment()
    ↓
Validate enrollment & deadline → Create submission → Return submission details

TEACHER → PATCH /submissions/{id}/grade → AssignmentService.gradeSubmission()
    ↓
Validate score range → Update submission with score & feedback
```

### 5. User Management APIs (`/api/v1/users`) - ADMIN only
- **GET /**: Lấy danh sách người dùng
- **POST /**: Tạo người dùng mới
- **GET /{userId}**: Chi tiết người dùng
- **PUT /{userId}**: Cập nhật người dùng
- **DELETE /{userId}**: Vô hiệu hóa người dùng

### 6. Admin APIs (`/api/v1/admin`)
- **GET /courses/pending**: Khóa học chờ duyệt
- **PATCH /courses/{id}/approve**: Duyệt khóa học
- **PATCH /courses/{id}/reject**: Từ chối khóa học
- **GET /analytics**: Thống kê hệ thống
- **GET /courses/all**: Tất cả khóa học
- **GET /users**: Quản lý người dùng

### 7. File Upload APIs (`/api/v1/files`)
- **POST /upload**: Upload file
- **POST /generate-signed-url**: Tạo URL upload có chữ ký
- **POST /validate-upload**: Xác thực upload
- **DELETE /delete**: Xóa file

## Bảo mật và Phân quyền

### 1. JWT Authentication
- **Access Token**: 24 giờ
- **Refresh Token**: 7 ngày
- **Secret Key**: Cấu hình trong application.yml

### 2. Role-based Access Control
```java
// SecurityConfig.java
.requestMatchers("/api/admin/**", "/api/v1/admin/**").hasRole("ADMIN")
.requestMatchers("/api/teacher/**", "/api/v1/teacher/**").hasAnyRole("ADMIN", "TEACHER")
.requestMatchers("/api/student/**", "/api/v1/student/**").hasAnyRole("ADMIN", "TEACHER", "STUDENT")
```

### 3. Method-level Security
```java
@PreAuthorize("hasRole('ADMIN')")
public class AdminController
```

### 4. CORS Configuration
- Cho phép tất cả origins với credentials
- Methods: GET, POST, PUT, DELETE, PATCH, OPTIONS
- Headers: tất cả

## Cơ sở dữ liệu

### 1. Schema Design
- **UUID Primary Keys**: Đảm bảo tính duy nhất toàn cầu
- **Foreign Key Constraints**: Đảm bảo referential integrity
- **Indexes**: Tối ưu performance cho các truy vấn thường xuyên
- **Unique Constraints**: Ngăn duplicate data

### 2. Flyway Migrations
- **V1**: Khởi tạo bảng course cơ bản
- **V2**: Thêm users, courses với UUID, course_enrollments
- **V3**: Thêm sections, lessons, assignments, submissions
- **V4**: Tạo assignment_submissions table
- **V5**: Thêm instructions cho assignments
- **V6**: Thêm description cho lessons

### 3. Sample Data
- Admin user: admin/admin123
- Teacher: teacher1/teacher123
- Student: student1/student123
- Sample courses: JAVA101, SPRING201

## Business Logic và Validation

### 1. Course Lifecycle Management
- **Draft**: Chỉ teacher có thể chỉnh sửa
- **Pending**: Chờ admin duyệt
- **Approved**: Công khai, cho phép enrollment
- **Rejected**: Có thể chỉnh sửa lại

### 2. Assignment Workflow
- Teacher tạo assignment cho course ở trạng thái DRAFT/REJECTED
- Student nộp bài trong deadline
- Teacher chấm điểm và feedback
- Unique constraint: mỗi student chỉ nộp 1 lần per assignment

### 3. Enrollment Logic
- Chỉ enroll vào course APPROVED
- Prevent duplicate enrollment
- Access control cho course content

### 4. File Upload
- Supported formats: jpg, png, pdf, doc, mp4, etc.
- Size limit: 10MB
- Organized by type and date: `/uploads/{type}/{year}/{month}/`

## API Response Format

### 1. Standard Response
```json
{
  "success": true,
  "data": {...},
  "message": "Success message",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

### 2. Error Response
```json
{
  "success": false,
  "error": "Error message",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

### 3. Paginated Response
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  }
}
```

## Monitoring và Logging

### 1. Health Check
- **Endpoint**: `/api/health`
- **Actuator**: `/actuator/health`

### 2. Logging Configuration
```yaml
logging:
  level:
    root: INFO
    com.example.lms: DEBUG
```

### 3. Swagger Documentation
- **URL**: `/swagger-ui.html`
- **API Docs**: `/v3/api-docs`
- **Server**: http://localhost:8088

## Deployment Configuration

### 1. Profiles
- **dev**: Development với H2/PostgreSQL local
- **prod**: Production với PostgreSQL remote

### 2. Environment Variables
- Database connection
- JWT secrets
- File upload paths
- CORS origins

## Đánh giá tổng thể

### Điểm mạnh
1. **Kiến trúc rõ ràng**: Phân lớp tốt, dễ maintain
2. **Security**: JWT + Role-based access control
3. **Database design**: Proper relationships, indexes
4. **API design**: RESTful, versioned, documented
5. **Business logic**: Comprehensive workflow management

### Điểm cần cải thiện
1. **Error handling**: Có thể chi tiết hơn
2. **Caching**: Chưa có Redis caching
3. **Testing**: Thiếu unit/integration tests
4. **Monitoring**: Chưa có metrics chi tiết
5. **File storage**: Hiện tại local, nên cloud storage

### Khuyến nghị phát triển tiếp
1. Thêm notification system (email, push)
2. Implement caching cho performance
3. Add comprehensive testing
4. Implement rate limiting
5. Add audit logging
6. Consider microservices architecture cho scale

---

**Tác giả**: Kilo Code - Senior Backend Developer
**Ngày phân tích**: 2025-10-03
**Phiên bản dự án**: 1.0.0