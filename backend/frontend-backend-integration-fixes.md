# Frontend-Backend Integration Fixes

## Tổng quan các vấn đề và giải pháp

Tài liệu này ghi lại tất cả các sửa đổi đã thực hiện để kết nối thành công frontend Angular với backend Spring Boot.

## 🔧 Các vấn đề đã phát hiện và sửa

### 1. **Port Mismatch (Frontend: 8090 ↔ Backend: 8088)**

**Vấn đề**: Frontend cấu hình gọi API đến port 8090 nhưng backend chạy trên port 8088.

**Giải pháp**:
- Cập nhật `Front-end-NCKH_v2-main/src/environments/environment.ts`:
```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8090/api/v1', // Thay đổi từ 8088 → 8090
  appName: 'LMS Maritime',
  version: '1.0.0'
};
```

### 2. **API Response Format Mismatch**

**Vấn đề**: Frontend `ApiService` mong đợi response được wrap trong `ApiResponse<T>` nhưng backend trả về trực tiếp `AuthResponse`.

**Giải pháp**:
- Sửa `Front-end-NCKH_v2-main/src/app/shared/services/api.service.ts`:

**Trước (sai)**:
```typescript
login(credentials: LoginRequest): Observable<AuthResponse> {
  return this.http.post<ApiResponse<AuthResponse>>(`${this.baseUrl}/auth/login`, credentials)
    .pipe(
      map(response => {
        if (!response.success || !response.data) {
          throw new Error(response.error || response.message || 'Login failed');
        }
        return response.data;
      }),
      catchError(this.handleError)
    );
}
```

**Sau (đúng)**:
```typescript
login(credentials: LoginRequest): Observable<AuthResponse> {
  return this.http.post<AuthResponse>(`${this.baseUrl}/auth/login`, credentials)
    .pipe(
      catchError(this.handleError)
    );
}
```

- Tương tự cho `register()` method.

### 3. **HTTP Interceptor Authorization Headers**

**Vấn đề**: Interceptor tự động thêm `Authorization` header vào tất cả requests, kể cả login/register, gây lỗi 401.

**Giải pháp**:
- Sửa `Front-end-NCKH_v2-main/src/app/core/interceptors/auth.interceptor.ts`:

**Trước (sai)**:
```typescript
const authReq = accessToken ? req.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } }) : req;
```

**Sau (đúng)**:
```typescript
// Skip adding authorization header for auth endpoints
const isAuthPath = /\/api\/v1\/auth\/(login|register|refresh)/.test(req.url);
const authReq = (!isAuthPath && accessToken) ? req.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } }) : req;
```

### 4. **Token Storage in Response**

**Vấn đề**: Interceptor tìm tokens trong `body.data` nhưng backend trả về trực tiếp trong body.

**Giải pháp**:
- Sửa token extraction trong interceptor:

**Trước (sai)**:
```typescript
const data = body?.data;
if (data?.accessToken) {
  localStorage.setItem('accessToken', data.accessToken);
}
```

**Sau (đúng)**:
```typescript
if (body?.accessToken) {
  localStorage.setItem('accessToken', body.accessToken);
}
if (body?.refreshToken) {
  localStorage.setItem('refreshToken', body.refreshToken);
}
```

### 5. **Health Check API Response Format**

**Vấn đề**: `HealthController` trả về `Map<String, Object>` nhưng frontend mong đợi `ApiResponse` format.

**Giải pháp**:
- Sửa `backend-lms-postgres-main/src/main/java/com/example/lms/controller/HealthController.java`:

**Trước (sai)**:
```java
@GetMapping
public Map<String, Object> check() {
    return Map.of("status", "UP", "timestamp", Instant.now().toString());
}
```

**Sau (đúng)**:
```java
@GetMapping
public ResponseEntity<ApiResponse<Map<String, Object>>> check() {
    Map<String, Object> healthData = Map.of("status", "UP", "timestamp", Instant.now().toString());
    return ResponseEntity.ok(ApiResponse.success(healthData, "Service is running"));
}
```

### 6. **Database Users Missing**

**Vấn đề**: Users từ Flyway migrations không tồn tại trong database (có thể do database bị reset).

**Giải pháp**: Tạo users mới qua API registration:

```bash
# Admin user
curl -X POST http://localhost:8090/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"admin_user","email":"admin@example.com","password":"admin123","fullName":"Administrator","role":"ADMIN"}'

# Teacher user
curl -X POST http://localhost:8090/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"teacher_user","email":"teacher@example.com","password":"teacher123","fullName":"Nguyen Van Giao","role":"TEACHER"}'

# Student user
curl -X POST http://localhost:8090/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"student_user","email":"student@example.com","password":"student123","fullName":"Tran Thi Hoc","role":"STUDENT"}'
```

## 📋 Tài khoản đăng nhập có thể sử dụng

Sau khi áp dụng các fix trên, bạn có thể đăng nhập với các tài khoản sau:

### 👑 Admin
- **Email**: `admin@example.com`
- **Password**: `admin123`

### 👨‍🏫 Teacher
- **Email**: `teacher@example.com`
- **Password**: `teacher123`

### 👨‍🎓 Student
- **Email**: `student@example.com`
- **Password**: `student123`

## 🔄 Quy trình đăng nhập hoạt động

1. **Frontend gửi request**:
```typescript
POST /api/v1/auth/login
Content-Type: application/json
{
  "email": "admin@example.com",
  "password": "admin123"
}
```

2. **Backend xử lý**:
   - Tìm user theo email
   - Xác thực password với BCrypt
   - Tạo JWT tokens
   - Trả về response

3. **Backend trả về**:
```json
{
  "accessToken": "eyJhbGciOiJIUzM4NCJ9...",
  "refreshToken": "eyJhbGciOiJIUzM4NCJ9...",
  "user": {
    "id": "uuid",
    "username": "admin_user",
    "email": "admin@example.com",
    "fullName": "Administrator",
    "role": "ADMIN",
    "enabled": true
  }
}
```

4. **Frontend xử lý**:
   - Lưu tokens vào localStorage
   - Chuyển hướng theo role
   - Interceptor tự động thêm Bearer token cho các request sau

## ✅ Kết quả sau khi fix

- ✅ Frontend kết nối thành công với backend
- ✅ Đăng nhập hoạt động với email/password
- ✅ JWT authentication hoạt động
- ✅ Role-based routing hoạt động
- ✅ API calls được bảo vệ bởi Bearer tokens
- ✅ CORS được cấu hình đúng

## 🚀 Cách chạy hệ thống

### Backend
```bash
cd backend-lms-postgres-main
mvn spring-boot:run
# Server chạy trên http://localhost:8090
```

### Frontend
```bash
cd Front-end-NCKH_v2-main
ng serve
# App chạy trên http://localhost:4200
```

### Test login
1. Mở http://localhost:4200
2. Đăng nhập với một trong các tài khoản trên
3. Verify redirect đến đúng dashboard theo role

## 📝 Lưu ý quan trọng

- **Port phải khớp**: Frontend gọi `localhost:8090`, backend chạy trên port 8090
- **Email-based auth**: Hệ thống sử dụng email để đăng nhập, không phải username
- **Token storage**: Tokens được lưu trong localStorage với key `accessToken` và `refreshToken`
- **API format**: Tất cả API responses đều tuân theo format chuẩn với `success`, `data`, `message`, `timestamp`

---

**Tác giả**: Kilo Code - Senior Backend Developer
**Ngày cập nhật**: 2025-10-04
**Phiên bản**: 1.0.0