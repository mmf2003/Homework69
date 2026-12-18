const database = db.getSiblingDB("studentDB");
const collection = database.getCollection("assignments");

print("========================================");
print("Homework69 - CRUD Operations");
print("========================================");

const initialCount = collection.countDocuments();

if (initialCount === 0) {
    throw new Error("Collection is empty. Run npm run db:init first.");
}

print("\nInitial document count: " + initialCount);

// 1. Find students with score greater than 80

print("\n1. Students with score greater than 80:");

const highScoreStudents = collection
    .find({ score: { $gt: 80 } })
    .sort({ score: -1 })
    .toArray();

printjson(highScoreStudents);

print("Found students: " + highScoreStudents.length);

// 2. Increase Andrew's score by 5

print("\n2. Increase student score by 5:");

const studentBefore = collection.findOne({
    name: "Andrew",
});

if (studentBefore && studentBefore.score < 85) {
    const updateResult = collection.updateOne(
        {
            name: "Andrew",
            score: { $lt: 85 },
        },
        {
            $inc: { score: 5 },
        },
    );

    print("Update result:");
    printjson(updateResult);

    const studentAfter = collection.findOne({
        name: "Andrew",
    });

    printjson({
        name: studentAfter.name,
        previousScore: studentBefore.score,
        currentScore: studentAfter.score,
        difference: studentAfter.score - studentBefore.score,
    });
} else {
    print("Update skipped: student is missing or already updated.");
}

// 3. Delete the student with the lowest score

print("\n3. Delete student with the lowest score:");

if (collection.countDocuments() === 5) {
    const deletedStudent = collection.findOneAndDelete(
        {},
        {
            sort: {
                score: 1,
                name: 1,
            },
        },
    );

    print("Deleted student:");
    printjson(deletedStudent);
} else {
    print("Deletion skipped: expected five initial documents.");
}

// 4. Projection

print("\n4. Student names and scores:");

const projectedStudents = collection
    .find(
        {},
        {
            _id: 0,
            name: 1,
            score: 1,
        },
    )
    .sort({ score: -1 })
    .toArray();

printjson(projectedStudents);

// 5. Final statistics

print("\n5. Final statistics:");

const totalStudents = projectedStudents.length;

const totalScore = projectedStudents.reduce(
    (sum, student) => sum + student.score,
    0,
);

const averageScore = totalStudents > 0 ? totalScore / totalStudents : 0;

printjson({
    totalStudents,
    totalScore,
    averageScore,
    highestScore: projectedStudents[0]?.score ?? null,
    lowestScore: projectedStudents.at(-1)?.score ?? null,
    studentsAbove80: collection.countDocuments({
        score: { $gt: 80 },
    }),
});

print("\n========================================");
print("CRUD operations completed.");
print("========================================");
