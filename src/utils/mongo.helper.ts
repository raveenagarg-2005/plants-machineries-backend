import mongoose, { ClientSession, Model, PipelineStage, Types } from "mongoose";
import { ApiError } from "../helper/error-handler/ApiError";
import { MongoObjectId } from "../types/mongo/mongo.type";
import { ENV } from "../config/env.config";

export function validateObjectId(
  id: string | MongoObjectId | any,
  strict = true,
  errorMessage?: string,
): MongoObjectId {
  if (!mongoose.isValidObjectId(id)) {
    if (strict) {
      throw new ApiError(400, errorMessage || "Invalid mongodb ID.");
    } else {
      return null as unknown as MongoObjectId;
    }
  }

  return new Types.ObjectId(id);
}

function shouldSkipTransactions(): boolean {
  const uri = ENV.MONGO_URL || "";

  const isLocal =
    uri.includes("localhost") ||
    uri.includes("127.0.0.1") ||
    uri.includes("0.0.0.0");

  const isAtlas = uri.startsWith("mongodb+srv://");

  if (isLocal) return true;
  if (isAtlas) return false;

  return false;
}

export function requireSession(session?: any) {
  const isRequired = !shouldSkipTransactions();
  if (isRequired && !session) {
    throw new ApiError(400, "Database session is required");
  }
}

export async function withMongoTransaction<T>(
  callback: (session: ClientSession) => Promise<T>,
): Promise<T> {
  if (shouldSkipTransactions()) {
    console.log("SKIP TRANSACTION");
    return callback(undefined as unknown as ClientSession);
  }
  const session = await mongoose.startSession();
  try {
    let result: T;
    await session.withTransaction(async () => {
      result = await callback(session);
    });
    return result!;
  } finally {
    await session.endSession();
  }
}

function explainFormatter(label: string, explain: any) {
  const stages = explain.stages || [{ $cursor: { queryPlanner: explain.queryPlanner } }];

  console.log("\n" + "=".repeat(50));
  console.log(`📊 ${label}`);
  console.log("=".repeat(50));

  const summary: string[] = [];

  const findScan = (p: any): string => {
    if (!p) return "UNKNOWN";
    if (p.stage === "COLLSCAN" || p.stage === "IXSCAN") return p.stage;
    // ← add this: GROUP means $count absorbed the scan — check deeper
    if (p.stage === "GROUP") return findScan(p.inputStage);
    return findScan(p.inputStage);
  };

  const findIndex = (p: any): string => {
    if (!p) return "none";
    if (p.indexName) return p.indexName;
    return findIndex(p.inputStage);
  };

  stages.forEach((stage: any, i: number) => {
    if (!stage) return;
    const stageKey = Object.keys(stage)[0];

    if (stageKey === "$cursor") {
      const winningPlan = stage.$cursor?.queryPlanner?.winningPlan;
      const execStats = stage.$cursor?.executionStats;

      console.log(`\n[Stage ${i + 1}] $MATCH (initial query)`);

      if (winningPlan) {
        const scanType = findScan(winningPlan);
        const indexUsed = findIndex(winningPlan);

        console.log(`  Scan Type     : ${scanType} ${scanType === "IXSCAN" ? "✅ (index used)" :
          scanType === "UNKNOWN" ? "✅ (merged into $count)" :  // ← add this
            "❌ (no index, full scan)"
          }`);
        console.log(`  Index Used    : ${indexUsed}`);
        if (scanType === "COLLSCAN") {
          summary.push(`❌ COLLSCAN — no index on $match fields`);
        } else if (scanType === "IXSCAN") {
          summary.push(`✅ IXSCAN — index '${indexUsed}' used on $match`); // ← use indexUsed not scanType
        } else {
          // UNKNOWN means $count absorbed the cursor — check nReturned
          summary.push(`✅ $match + $count — lean pipeline, no lookups`);
        }
      }

      if (execStats) {
        console.log(`  Docs Examined : ${execStats.totalDocsExamined}`);
        console.log(`  Docs Returned : ${execStats.nReturned}`);
        console.log(`  Exec Time     : ${execStats.executionTimeMillis}ms`);

        if (execStats.nReturned === 1 && execStats.totalDocsExamined <= 20) {
          summary.push(`✅ Count pipeline — examined ${execStats.totalDocsExamined} docs`);
        } else if (execStats.totalDocsExamined > execStats.nReturned * 10) {
          summary.push(`❌ Examined ${execStats.totalDocsExamined} but returned ${execStats.nReturned} — needs better index!`);
        } else {
          summary.push(`✅ Efficient scan — examined ${execStats.totalDocsExamined} returned ${execStats.nReturned}`);
        }
      }
    }

    if (stageKey === "$lookup") {
      const lookup = stage.$lookup;
      const execStats = stage.$lookup?.executionStats;
      console.log(`\n[Stage ${i + 1}] $LOOKUP`);
      console.log(`  Joins To      : ${lookup?.from || "unknown"}`);
      console.log(`  Strategy      : ${lookup?.strategy || "unknown"}`);
      if (execStats) {
        console.log(`  Exec Time     : ${execStats.executionTimeMillis}ms`);
      }
      summary.push(`❌ $lookup joining '${lookup?.from}' on every matched doc`);
    }

    if (stageKey === "$facet") {
      console.log(`\n[Stage ${i + 1}] $FACET`);
      console.log(`  Memory Buffer : 100MB ❌`);
      console.log(`  Branches      : ${Object.keys(stage.$facet).join(", ")}`);
      summary.push(`❌ $facet buffered ALL matched+joined docs in 100MB RAM`);
    }

    if (stageKey === "$unwind") {
      console.log(`\n[Stage ${i + 1}] $UNWIND`);
      console.log(`  Field         : ${stage.$unwind?.path || stage.$unwind}`);
    }
  });

  console.log(`\n💬 What's happening:`);
  summary.forEach(s => console.log(`   ${s}`));
  console.log("\n" + "=".repeat(50));
}

export async function getMongoQueryRunTimePlan<ModelType>(
  model: Model<ModelType>,
  pipeline: PipelineStage[],
  label: string = "QUERY PLAN"
) {
  if (model?.db?.db) {
    const stats = await model?.db.db.command({
      explain: {
        aggregate: model.collection.name,
        pipeline: pipeline,
        cursor: {}
      },
      verbosity: 'executionStats'
    });


    explainFormatter(label, stats);
    return stats;
  }
  return null;
}
