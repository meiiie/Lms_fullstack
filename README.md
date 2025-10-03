# LMS Fullstack Application

Hệ thống Learning Management System (LMS) hoàn chỉnh với Spring Boot backend và Angular frontend.

## 📁 Cấu trúc dự án

```
Lms_fullstack/
├── backend/          # Spring Boot API server
├── frontend/         # Angular web application
└── README.md         # Tài liệu dự án
```

## 🚀 Khởi chạy nhanh

### Backend (Port 8090)
```bash
cd backend
mvn spring-boot:run
```

### Frontend (Port 4200)
```bash
cd frontend
npm install
ng serve
```

### Truy cập
- **Frontend**: http://localhost:4200
- **Backend API**: http://localhost:8090/api/v1
- **Swagger Docs**: http://localhost:8090/swagger-ui

## 🔐 Tài khoản đăng nhập

### 👑 Admin
- Email: `admin@example.com`
- Password: `admin123`

### 👨‍🏫 Teacher
- Email: `teacher@example.com`
- Password: `teacher123`

### 👨‍🎓 Student
- Email: `student@example.com`
- Password: `student123`

## 🛠️ Công nghệ sử dụng

### Backend
- **Java 21** + Spring Boot 3.5.6
- **PostgreSQL** + Flyway migrations
- **JWT Authentication** + Spring Security
- **JPA/Hibernate** + Maven

### Frontend
- **Angular 20** + TypeScript
- **Tailwind CSS** + Angular Signals
- **RxJS** + HttpClient interceptors

## 📚 Tính năng chính

- ✅ **Xác thực & Phân quyền** (JWT + Role-based)
- ✅ **Quản lý khóa học** (CRUD operations)
- ✅ **Hệ thống bài tập** (Assignment submission)
- ✅ **Quản lý người dùng** (Admin/Teacher/Student)
- ✅ **Dashboard phân tích** (Analytics & reporting)
- ✅ **Upload file** (File management)

## 🔧 Cấu hình môi trường

### Database (PostgreSQL)
```yaml
# backend/src/main/resources/application-dev.yml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/lms
    username: lms
    password: lms
```

### Frontend API
```typescript
// frontend/src/environments/environment.ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8090/api/v1'
};
```

## 📋 API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Đăng nhập
- `POST /api/v1/auth/register` - Đăng ký
- `GET /api/v1/auth/me` - Thông tin user hiện tại

### Courses
- `GET /api/v1/courses` - Danh sách khóa học
- `POST /api/v1/courses` - Tạo khóa học
- `GET /api/v1/courses/{id}` - Chi tiết khóa học

### Assignments
- `GET /api/v1/assignments` - Danh sách bài tập
- `POST /api/v1/assignments` - Tạo bài tập
- `POST /api/v1/assignments/{id}/submit` - Nộp bài

### Admin
- `GET /api/v1/admin/users` - Quản lý users
- `GET /api/v1/admin/courses` - Quản lý courses
- `GET /api/v1/admin/analytics` - Thống kê hệ thống

## 🐳 Docker (Tùy chọn)

```bash
# Chạy PostgreSQL + pgAdmin
docker compose -f backend/docker-compose.yml up -d

# Truy cập pgAdmin: http://localhost:8081
# Email: admin@devmail.net
# Password: S3cure!Passw0rd
```

## 📖 Tài liệu bổ sung

- [Frontend-Backend Integration Fixes](./backend/frontend-backend-integration-fixes.md)
- [Backend Analysis](./backend/project-analysis.md)
- [Backend README](./backend/README.md)

## 🤝 Đóng góp

1. Fork repository
2. Tạo feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Mở Pull Request

## 📄 License

MIT License

---

**LMS Fullstack Team** 🚀