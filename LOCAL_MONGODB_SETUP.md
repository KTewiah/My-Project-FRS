# Local MongoDB Setup Instructions for SafeReport Ghana

## Prerequisites

✅ You have already installed MongoDB locally on your Windows system

## Quick Setup Guide

### 1. Verify MongoDB Installation

First, let's verify that MongoDB is properly installed and running:

```bash
# Check if MongoDB service is running
net start | findstr MongoDB

# If not running, start it:
net start MongoDB

# Or start manually:
mongod --config "C:\Program Files\MongoDB\Server\[version]\bin\mongod.cfg"
```

### 2. Initialize Local Database

Run the database initialization script:

```bash
# Initialize local MongoDB with all collections and sample data
npm run init-local-db

# Create admin user with your credentials
npm run create-admin

# Add sample data for testing analytics
npm run seed-sample-data
```

This will:

- Create all necessary collections (reports, users, admins, tips, etc.)
- Set up proper indexes for optimal performance
- Create admin accounts with proper credentials
- Insert sample fraud prevention tips
- Add sample reports for testing analytics
- Configure the database for your application

### 3. Start Your Application

```bash
# Start the development server
npm run dev
```

Your application will now use the local MongoDB instance instead of Atlas!

## Database Management Commands

### Check Database Status

```bash
# Get detailed statistics about your local database
npm run local-db-stats

# Test the database connection
npm run local-db-test
```

### Manual Database Operations

```bash
# View all available commands
node local-db-manager.js

# Get database statistics
node local-db-manager.js stats

# Test connection
node local-db-manager.js test

# Create/recreate indexes
node local-db-manager.js indexes
```

## Configuration Details

### Environment Variables (.env.local)

```
MONGODB_URI=mongodb://localhost:27017/fraud_reporting_local
MONGODB_URI_BACKUP=mongodb+srv://... (Atlas as backup)
MONGODB_DB=fraud_reporting_local
```

### Default Admin Credentials

**Primary Admin (Your usual login):**

- **Email**: larteylx8@gmail.com
- **Password**: admin123!

**Default Admin:**

- **Email**: admin@fraudreport.gov.gh
- **Password**: admin123

⚠️ **Important**: Change these credentials in production!

## Troubleshooting

### MongoDB Not Starting?

1. **Check if service is installed**:

   ```bash
   sc query MongoDB
   ```

2. **Start the service**:

   ```bash
   net start MongoDB
   ```

3. **Check logs** (if MongoDB isn't starting):
   - Look in `C:\data\logs\mongodb.log`
   - Check `C:\data\db` directory exists and has proper permissions

### Connection Issues?

1. **Verify MongoDB is listening on port 27017**:

   ```bash
   netstat -an | findstr 27017
   ```

2. **Test connection manually**:

   ```bash
   mongo mongodb://localhost:27017/fraud_reporting_local
   ```

3. **Check firewall settings** (Windows Defender might block MongoDB)

### Database Performance

- Default cache size is set to 1GB in `mongod.conf`
- Adjust based on your system RAM
- Monitor performance with `npm run local-db-stats`

## File Structure

```
fraud_reporting/
├── .env.local                 # Environment configuration
├── init-local-database.js     # Database initialization script
├── local-db-manager.js        # Database management utility
├── mongod.conf               # MongoDB configuration file
└── LOCAL_MONGODB_SETUP.md    # This file
```

## Benefits of Local Setup

### Performance

- ✅ No network latency
- ✅ No connection timeouts
- ✅ Faster development and testing

### Development

- ✅ Work offline
- ✅ Full control over database
- ✅ Easy to reset and test

### Cost

- ✅ No cloud costs
- ✅ No bandwidth charges
- ✅ Unlimited development usage

## Data Migration (Optional)

### Export from Atlas (if you want to keep existing data)

```bash
# Install MongoDB Database Tools first
# Then export from Atlas:
mongodump --uri "mongodb+srv://admin:andsowhat@cluster0.inq2kts.mongodb.net/fraud_reporting"

# Import to local:
mongorestore --host localhost:27017 --db fraud_reporting_local dump/fraud_reporting/
```

### Backup Your Local Database

```bash
# Create backup
mongodump --host localhost:27017 --db fraud_reporting_local --out ./backup

# Restore from backup
mongorestore --host localhost:27017 --db fraud_reporting_local ./backup/fraud_reporting_local/
```

## Production Considerations

When you're ready for production:

1. Update `.env.local` to use production MongoDB URI
2. Enable authentication in MongoDB
3. Configure proper security settings
4. Set up regular backups
5. Monitor performance and optimize

## Support

If you encounter any issues:

1. Check MongoDB service status
2. Review MongoDB logs
3. Test connection with `npm run local-db-test`
4. Verify environment variables in `.env.local`

Your local MongoDB setup is now complete! 🎉
