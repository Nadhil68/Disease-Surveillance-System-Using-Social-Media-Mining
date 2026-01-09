@echo off
REM Start MongoDB locally (assuming mongod is in PATH or installed)
echo Starting MongoDB...
mongod --dbpath ./data/db --port 27017

REM If mongod is not in PATH, try the default installation path
if %ERRORLEVEL% NEQ 0 (
    echo Trying default MongoDB installation path...
    "C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe" --dbpath ./data/db --port 27017
)
