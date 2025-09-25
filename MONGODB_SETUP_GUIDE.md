# MongoDB Local Setup Guide

## Install MongoDB Community Edition

1. Download MongoDB from: https://www.mongodb.com/try/download/community
2. Select "Windows" and "msi" installer
3. Run the installer with default settings
4. MongoDB will be installed to: C:\Program Files\MongoDB\Server\[version]

## Start MongoDB Service

### Method 1: Windows Service (Recommended)

```cmd
# Start MongoDB service
net start MongoDB

# Stop MongoDB service
net stop MongoDB

# Check if service is running
sc query MongoDB
```

### Method 2: Manual Start

```cmd
# Create data directory if it doesn't exist
mkdir C:\data\db

# Start MongoDB manually
"C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe" --dbpath C:\data\db
```

## Connect and Check Data

### Using MongoDB Shell

```cmd
# Connect to local MongoDB
mongosh

# Switch to your database
use fraud_reporting_local

# List collections
show collections

# Count documents in admins collection
db.admins.countDocuments()

# Find all admins (excluding passwords)
db.admins.find({}, {password: 0})

# Count fraud reports
db.fraud_reports.countDocuments()

# Show sample fraud reports
db.fraud_reports.find().limit(3)
```

### Using MongoDB Compass (GUI)

1. Download from: https://www.mongodb.com/products/compass
2. Connect to: mongodb://localhost:27017
3. Browse databases and collections visually

## Alternative: Use Our Check Script

After MongoDB is running, you can use:

```cmd
node check-database.js
```

This will show all your data in both local and Atlas databases.
