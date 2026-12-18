const database = db.getSiblingDB("studentDB");
const collection = database.getCollection("assignments");

print("========================================");
print("Homework69 - Aggregation Pipeline");
print("========================================");

if (collection.countDocuments() === 0) {
    throw new Error("Collection is empty. Run npm run db:init first.");
}

// 1. Average score by subject

print("\n1. Average score by subject:");

const averageBySubject = collection
    .aggregate([
        {
            $group: {
                _id: "$subject",
                averageScore: { $avg: "$score" },
            },
        },
        {
            $sort: { averageScore: -1 },
        },
    ])
    .toArray();

printjson(averageBySubject);

// 2. Subjects with average score above 75

print("\n2. Subjects with average score above 75:");

const filteredSubjects = collection
    .aggregate([
        {
            $group: {
                _id: "$subject",
                averageScore: { $avg: "$score" },
            },
        },
        {
            $match: {
                averageScore: { $gt: 75 },
            },
        },
        {
            $sort: { averageScore: -1 },
        },
    ])
    .toArray();

printjson(filteredSubjects);

// 3. Additional filtering demonstration

print("\n3. Subjects with average score above 85:");

const topSubjects = collection
    .aggregate([
        {
            $group: {
                _id: "$subject",
                averageScore: { $avg: "$score" },
            },
        },
        {
            $match: {
                averageScore: { $gt: 85 },
            },
        },
        {
            $sort: { averageScore: -1 },
        },
    ])
    .toArray();

printjson(topSubjects);

// 4. Extended subject statistics

print("\n4. Extended subject statistics:");

const subjectStatistics = collection
    .aggregate([
        {
            $group: {
                _id: "$subject",
                studentCount: { $sum: 1 },
                totalScore: { $sum: "$score" },
                averageScore: { $avg: "$score" },
                minScore: { $min: "$score" },
                maxScore: { $max: "$score" },
                students: { $push: "$name" },
            },
        },
        {
            $project: {
                _id: 0,
                subject: "$_id",
                studentCount: 1,
                totalScore: 1,
                averageScore: {
                    $round: ["$averageScore", 2],
                },
                minScore: 1,
                maxScore: 1,
                students: 1,
            },
        },
        {
            $sort: { averageScore: -1 },
        },
    ])
    .toArray();

printjson(subjectStatistics);

// 5. Overall student statistics

print("\n5. Overall student statistics:");

const overallStatistics = collection
    .aggregate([
        {
            $group: {
                _id: null,
                totalStudents: { $sum: 1 },
                totalScore: { $sum: "$score" },
                averageScore: { $avg: "$score" },
                minScore: { $min: "$score" },
                maxScore: { $max: "$score" },
                subjects: { $addToSet: "$subject" },
            },
        },
        {
            $project: {
                _id: 0,
                totalStudents: 1,
                totalScore: 1,
                averageScore: {
                    $round: ["$averageScore", 2],
                },
                minScore: 1,
                maxScore: 1,
                totalSubjects: { $size: "$subjects" },
                subjects: 1,
            },
        },
    ])
    .toArray();

printjson(overallStatistics[0]);

// 6. Aggregation summary

print("\n6. Aggregation summary:");

printjson({
    totalSubjects: averageBySubject.length,
    subjectsAbove75: filteredSubjects.length,
    subjectsAbove85: topSubjects.length,
    bestSubject: averageBySubject[0]?._id ?? null,
    bestAverageScore: averageBySubject[0]?.averageScore ?? null,
});

print("\n========================================");
print("Aggregation operations completed.");
print("========================================");
