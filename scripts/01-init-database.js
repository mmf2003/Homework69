const database = db.getSiblingDB("studentDB");

print("========================================");
print("Homework69 - Database Initialization");
print("========================================");

const students = [
    {
        name: "Alice",
        subject: "Mathematics",
        score: 92,
    },
    {
        name: "Andrew",
        subject: "Mathematics",
        score: 82,
    },
    {
        name: "Bob",
        subject: "Physics",
        score: 78,
    },
    {
        name: "Charlie",
        subject: "Physics",
        score: 88,
    },
    {
        name: "David",
        subject: "History",
        score: 65,
    },
];

print("\nDatabase: " + database.getName());

const collections = database.getCollectionNames();

if (!collections.includes("assignments")) {
    database.createCollection("assignments");

    print("Collection created: assignments");
} else {
    print("Collection already exists: assignments");
}

const collection = database.getCollection("assignments");

const existingCount = collection.countDocuments();

if (existingCount === 0) {
    const result = collection.insertMany(students);

    print("\nDocuments inserted successfully:");
    printjson(result);
} else {
    print("\nCollection already contains documents.");
    print("Initialization skipped to prevent duplicates.");
}

print("\nCurrent documents:");

printjson(collection.find().sort({ name: 1 }).toArray());

print("\nCollection statistics:");

printjson({
    database: database.getName(),
    collection: collection.getName(),
    totalDocuments: collection.countDocuments(),
    totalSubjects: collection.distinct("subject").length,
    indexes: collection.getIndexes().length,
});

print("\n========================================");
print("Database initialization completed.");
print("========================================");
