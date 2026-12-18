const database = db.getSiblingDB("studentDB");

print("========================================");
print("Homework69 - Database Reset");
print("========================================");

const collectionsToReset = ["assignments", "query_explain_results"];

const existingCollections = database.getCollectionNames();

for (const name of collectionsToReset) {
    if (existingCollections.includes(name)) {
        database.getCollection(name).drop();

        print(`Collection removed: ${name}`);
    } else {
        print(`Collection does not exist: ${name}`);
    }
}

print("\nPreserved collections:");

printjson(database.getCollectionNames());

print("\n========================================");
print("Database reset completed.");
print("========================================");
