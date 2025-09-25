# Evidence File Security Implementation

## 🔒 Security Features Implemented

### 1. **File Upload Security**

#### File Type Validation

- **Allowed Types**: Only specific MIME types are permitted:
  - Images: `image/jpeg`, `image/png`, `image/gif`, `image/webp`
  - Documents: `application/pdf`, `text/plain`, `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
  - Videos: `video/mp4`, `video/mpeg`, `video/quicktime`
- **Rejection**: Any file with unauthorized MIME type is automatically rejected and deleted

#### File Size Limits

- **Maximum Size**: 10MB per file
- **Validation**: Server-side validation before processing
- **Cleanup**: Files exceeding limit are immediately deleted

#### Filename Security

- **Sanitization**: All filenames are sanitized to prevent directory traversal attacks
- **Pattern**: `reportId_timestamp_randomId.extension`
- **Character Filtering**: Only alphanumeric, dots, and dashes allowed

### 2. **Storage Security**

#### Secure File Naming

```javascript
// Example secure filename generation
const secureFilename = `${reportId}_${timestamp}_${randomId}${fileExtension}`;
// Result: 507f1f77bcf86cd799439011_1691234567890_a1b2c3d4e5f6g7h8.jpg
```

#### File Integrity

- **Hash Generation**: SHA-256 hash calculated for each file
- **Integrity Checks**: Hash verification on every download
- **Tamper Detection**: Files with mismatched hashes are rejected

#### Storage Location

- **Path**: `uploads/evidence/` (outside web root)
- **Permissions**: Read-only for web server
- **Organization**: Files organized by secure naming convention

### 3. **Access Control**

#### Admin-Only Downloads

- **Authentication**: Multiple authentication methods supported
- **Authorization**: Only admin and investigator roles can download
- **Session Validation**: Admin session expiry checked

#### Download Audit Trail

- **Logging**: Every file download is logged with:
  - File ID and Report ID
  - User who downloaded
  - Timestamp
  - IP address and User Agent
- **Storage**: Audit logs stored in `file_downloads` collection

### 4. **API Security**

#### Request Validation

- **ObjectId Validation**: All IDs validated before database queries
- **Report Association**: Files can only be accessed through their associated reports
- **Cross-Reference**: File-report relationships verified

#### Headers and Response Security

- **Content-Type**: Proper MIME type headers set
- **Content-Disposition**: Attachment headers prevent XSS
- **File Hash**: Integrity hash included in response headers

## 🛡️ Security Measures

### Input Validation

1. **File MIME Type**: Validated against whitelist
2. **File Size**: Hard limit enforcement
3. **Filename**: Sanitized and randomized
4. **Report ID**: Valid ObjectId format required

### Access Control

1. **Authentication**: Admin session or JWT token required
2. **Authorization**: Role-based access (admin/investigator only)
3. **File Ownership**: Files can only be accessed through their reports

### Data Protection

1. **File Hashing**: SHA-256 integrity verification
2. **Secure Storage**: Files stored outside web root
3. **Audit Logging**: Complete download audit trail
4. **Automatic Cleanup**: Failed uploads immediately deleted

### Network Security

1. **HTTPS Only**: File transfers over encrypted connection
2. **Stream Processing**: Files streamed, not loaded into memory
3. **Size Limits**: Prevents DoS through large file uploads

## 📋 API Endpoints

### Upload Files

```
POST /api/files/evidence
Content-Type: multipart/form-data

Required Fields:
- reportId: Valid ObjectId
- evidence: File(s) to upload

Security Features:
- File type validation
- Size limit enforcement
- Filename sanitization
- Hash generation
```

### Download Files

```
GET /api/files/evidence?fileId={id}&reportId={id}
Headers:
- X-Admin-Auth: Admin session data
OR
- Authorization: Bearer {jwt-token}

Security Features:
- Admin authentication required
- File integrity verification
- Download audit logging
- Secure file streaming
```

## 🔍 Admin Interface Features

### Evidence Display

- **File Count**: Shows number of attached files
- **File Types**: Visual icons for different file types
- **File Size**: Human-readable size display
- **Upload Date**: When file was attached

### Download Functionality

- **Secure Download**: Admin-only file access
- **Original Filename**: Downloads with original name
- **Integrity Check**: Hash verification before download
- **Error Handling**: Clear error messages for failed downloads

### File Preview

- **Image Preview**: Secure image preview in new window
- **File Info**: Displays file metadata
- **Security**: Preview uses temporary blob URLs

## 🚨 Security Considerations

### Potential Threats Mitigated

1. **File Upload Attacks**: MIME type and size validation
2. **Directory Traversal**: Filename sanitization
3. **Unauthorized Access**: Admin-only download restrictions
4. **File Tampering**: Hash-based integrity checks
5. **DoS Attacks**: File size limits and cleanup procedures

### Monitoring and Alerts

- **Audit Trail**: Complete file access logging
- **Failed Attempts**: Unauthorized access attempts logged
- **Integrity Failures**: Hash mismatch alerts
- **Storage Monitoring**: File system usage tracking

## 📝 Usage Instructions

### For Administrators

1. **Viewing Evidence**:

   - Access admin reports page
   - Click "View" on any report
   - Evidence files shown in dedicated section

2. **Downloading Files**:

   - Click "Download" button next to file
   - File downloads with original name
   - Download is logged for audit

3. **Previewing Images**:
   - Click "Preview" for image files
   - Opens secure preview window
   - Temporary access with automatic cleanup

### For Developers

1. **Adding File Support**:

   - Update `ALLOWED_TYPES` array for new file types
   - Ensure proper MIME type validation
   - Test with various file sizes and types

2. **Security Updates**:
   - Regularly update file type whitelist
   - Monitor audit logs for suspicious activity
   - Review and update size limits as needed

## 🔄 Maintenance

### Regular Tasks

- **Audit Log Review**: Weekly review of download logs
- **Storage Cleanup**: Remove orphaned files monthly
- **Security Updates**: Update validation rules as needed
- **Performance Monitoring**: Track upload/download performance

### Backup Considerations

- **Evidence Files**: Include in backup strategy
- **Audit Logs**: Retain for compliance requirements
- **Hash Verification**: Verify backup integrity

This implementation provides enterprise-level security for evidence file handling while maintaining usability for administrators.
