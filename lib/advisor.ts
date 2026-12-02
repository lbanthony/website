// =====================================================================
// AI Architecture Advisor: calculation engine.
//
// Pure, deterministic functions with no UI and no network. Every number the
// Advisor shows comes from here, and every formula is covered by
// tests/advisor.test.ts. Results are planning estimates, not guarantees:
// real capacity depends on the runtime, the model, and measured benchmarks.
// =====================================================================

export type Privacy = "standard" | "sensitive" | "on-premises";

export type ModelClass = {
  id: string;
  label: string;
  paramsB: number; // parameters, in billions
  layers: number;
  kvHeads: number; // key/value heads (grouped-query attention)
  headDim: number;
};

// Illustrative shapes based on common open-weight designs that use
// grouped-query attention. Check your model's own configuration file.
export const modelClasses: ModelClass[] = [
  { id: "8b", label: "8B class", paramsB: 8, layers: 32, kvHeads: 8, headDim: 128 },
  { id: "14b", label: "14B class", paramsB: 14, layers: 48, kvHeads: 8, headDim: 128 },
  { id: "32b", label: "32B class", paramsB: 32, layers: 64, kvHeads: 8, headDim: 128 },
  { id: "70b", label: "70B class", paramsB: 70, layers: 80, kvHeads: 8, headDim: 128 },
];

// Effective bits per weight include the scales and offsets that group-wise
// quantization stores alongside the weights.
export const quantizations = [
  { id: "4bit", label: "4-bit", bitsPerWeight: 4.5 },
  { id: "8bit", label: "8-bit", bitsPerWeight: 8.5 },
  { id: "16bit", label: "16-bit (unquantized)", bitsPerWeight: 16 },
] as const;

export type AdvisorInputs = {
  // Workload
  totalUsers: number;
  activeShare: number; // % of users active on a working day
  requestsPerActiveUser: number; // per working day
  inputTokens: number; // per request
  outputTokens: number; // per request
  workingDays: number; // per month
  workingHours: number; // per working day
  peakConcurrent: number; // simultaneous requests at the busiest moment
  targetTokensPerSecond: number; // generation speed each person should see
  // Model
  modelClass: string;
  quantization: string;
  contextLength: number; // tokens held per request, worst case
  kvCacheBits: number; // precision of the key/value cache
  runtimeOverheadPct: number; // runtime buffers, activations, fragmentation
  // Local hardware and operations
  memoryPerMachineGB: number;
  systemReserveGB: number; // memory kept for the operating system and services
  maxMachines: number;
  hardwareCostPerMachine: number;
  powerWattsPerMachine: number; // average draw
  poweredHoursPerMonth: number;
  energyPricePerKWh: number;
  opsCostPerMonth: number; // people time, networking, monitoring
  maintenancePctPerYear: number; // % of hardware cost
  // Cloud
  cloudInputPricePerM: number; // per million input tokens
  cloudOutputPricePerM: number; // per million output tokens
  // Requirements
  privacy: Privacy;
  evaluationMonths: number;
};

export const exampleInputs: AdvisorInputs = {
  totalUsers: 200,
  activeShare: 50,
  requestsPerActiveUser: 12,
  inputTokens: 2000,
  outputTokens: 500,
  workingDays: 21,
  workingHours: 8,
  peakConcurrent: 12,
  targetTokensPerSecond: 20,
  modelClass: "14b",
  quantization: "4bit",
  contextLength: 16384,
  kvCacheBits: 16,
  runtimeOverheadPct: 15,
  memoryPerMachineGB: 128,
  systemReserveGB: 16,
  maxMachines: 4,
  hardwareCostPerMachine: 5000,
  powerWattsPerMachine: 150,
  poweredHoursPerMonth: 730,
  energyPricePerKWh: 0.15,
  opsCostPerMonth: 400,
  maintenancePctPerYear: 5,
  cloudInputPricePerM: 3,
  cloudOutputPricePerM: 15,
  privacy: "sensitive",
  evaluationMonths: 36,
};

// Fictional organizations and invented workloads. No real customer data.
export const presets: { id: string; label: string; summary: string; inputs: AdvisorInputs }[] = [
  {
    id: "small-business",
    label: "Small business knowledge assistant",
    summary: "40 staff asking questions about internal policies and documents.",
    inputs: {
      ...exampleInputs,
      totalUsers: 40,
      activeShare: 60,
      requestsPerActiveUser: 10,
      inputTokens: 1500,
      outputTokens: 400,
      workingDays: 22,
      peakConcurrent: 4,
      modelClass: "8b",
      contextLength: 8192,
      memoryPerMachineGB: 64,
      maxMachines: 2,
      hardwareCostPerMachine: 2500,
      opsCostPerMonth: 200,
      privacy: "sensitive",
    },
  },
  {
    id: "research-group",
    label: "University research group",
    summary: "25 researchers working with long papers that must stay on site.",
    inputs: {
      ...exampleInputs,
      totalUsers: 25,
      activeShare: 80,
      requestsPerActiveUser: 30,
      inputTokens: 6000,
      outputTokens: 800,
      workingDays: 22,
      peakConcurrent: 6,
      modelClass: "32b",
      contextLength: 32768,
      privacy: "on-premises",
    },
  },
  {
    id: "coding-lab",
    label: "Education coding lab",
    summary: "300 students in short, bursty class sessions.",
    inputs: {
      ...exampleInputs,
      totalUsers: 300,
      activeShare: 70,
      requestsPerActiveUser: 15,
      inputTokens: 2000,
      outputTokens: 600,
      workingDays: 20,
      workingHours: 7,
      peakConcurrent: 40,
      modelClass: "14b",
      contextLength: 16384,
      privacy: "sensitive",
    },
  },
  {
    id: "enterprise-docs",
    label: "Enterprise document assistant",
    summary: "2,000 employees summarizing and drafting from company documents.",
    inputs: {
      ...exampleInputs,
      totalUsers: 2000,
      activeShare: 40,
      requestsPerActiveUser: 8,
      inputTokens: 4000,
      outputTokens: 700,
      workingDays: 21,
      peakConcurrent: 60,
      modelClass: "70b",
      contextLength: 32768,
      memoryPerMachineGB: 192,
      maxMachines: 8,
      hardwareCostPerMachine: 7000,
      opsCostPerMonth: 1500,
      privacy: "standard",
    },
  },
];

export type MemoryEstimate = {
  weightsGB: number;
  kvCacheGB: number;
  runtimeGB: number;
  totalGB: number;
  kvBytesPerToken: number;
  usablePerMachineGB: number;
  // How several machines would be used, if more than one is needed:
  // "replicas" runs a full copy of the model on each machine and spreads
  // requests across them; "split" divides one model across machines because
  // the model itself is too large for one machine.
  mode: "single" | "replicas" | "split";
  requestsPerMachine: number | null; // for "single" and "replicas"
  machinesNeeded: number; // memory only; Infinity if a machine has no usable memory
  fitsSingleMachine: boolean;
};

export function estimateMemory(i: AdvisorInputs): MemoryEstimate {
  const model = modelClasses.find((m) => m.id === i.modelClass) ?? modelClasses[0];
  const quant = quantizations.find((q) => q.id === i.quantization) ?? quantizations[0];
  const weightsGB = (model.paramsB * quant.bitsPerWeight) / 8;
  // Keys and values (x2), for every layer and key/value head.
  const kvBytesPerToken = 2 * model.layers * model.kvHeads * model.headDim * (i.kvCacheBits / 8);
  const kvCacheGB = (kvBytesPerToken * i.contextLength * Math.max(1, i.peakConcurrent)) / 1e9;
  const runtimeGB = ((weightsGB + kvCacheGB) * i.runtimeOverheadPct) / 100;
  const totalGB = weightsGB + kvCacheGB + runtimeGB;
  const usablePerMachineGB = Math.max(0, i.memoryPerMachineGB - i.systemReserveGB);
  const overhead = 1 + i.runtimeOverheadPct / 100;
  const weightsWithOverhead = weightsGB * overhead;
  const kvPerRequestGB = ((kvBytesPerToken * i.contextLength) / 1e9) * overhead;
  const fitsSingleMachine = totalGB <= usablePerMachineGB;
  const perMachine =
    weightsWithOverhead < usablePerMachineGB && kvPerRequestGB > 0
      ? Math.floor((usablePerMachineGB - weightsWithOverhead) / kvPerRequestGB)
      : 0;
  let mode: MemoryEstimate["mode"];
  let machinesNeeded: number;
  if (usablePerMachineGB <= 0) {
    mode = "split";
    machinesNeeded = Infinity;
  } else if (fitsSingleMachine) {
    mode = "single";
    machinesNeeded = 1;
  } else if (perMachine >= 1) {
    mode = "replicas";
    machinesNeeded = Math.ceil(Math.max(1, i.peakConcurrent) / perMachine);
  } else {
    mode = "split";
    machinesNeeded = Math.ceil(totalGB / usablePerMachineGB);
  }
  return {
    weightsGB,
    kvCacheGB,
    runtimeGB,
    totalGB,
    kvBytesPerToken,
    usablePerMachineGB,
    mode,
    requestsPerMachine: mode === "split" ? null : perMachine,
    machinesNeeded,
    fitsSingleMachine,
  };
}

export type WorkloadEstimate = {
  activeUsers: number;
  requestsPerMonth: number;
  inputTokensPerMonth: number;
  outputTokensPerMonth: number;
  averageConcurrent: number; // during working hours
  peakOutputTokensPerSecond: number; // what the hardware must sustain at peak
  peakToAverage: number;
};

export function estimateWorkload(i: AdvisorInputs): WorkloadEstimate {
  const activeUsers = Math.round((i.totalUsers * i.activeShare) / 100);
  const requestsPerDay = activeUsers * i.requestsPerActiveUser;
  const requestsPerMonth = requestsPerDay * i.workingDays;
  const secondsPerRequest = i.targetTokensPerSecond > 0 ? i.outputTokens / i.targetTokensPerSecond : 0;
  const workingSeconds = Math.max(1, i.workingHours * 3600);
  const averageConcurrent = (requestsPerDay * secondsPerRequest) / workingSeconds;
  return {
    activeUsers,
    requestsPerMonth,
    inputTokensPerMonth: requestsPerMonth * i.inputTokens,
    outputTokensPerMonth: requestsPerMonth * i.outputTokens,
    averageConcurrent,
    peakOutputTokensPerSecond: i.peakConcurrent * i.targetTokensPerSecond,
    peakToAverage: averageConcurrent > 0 ? i.peakConcurrent / averageConcurrent : Infinity,
  };
}

export type CostEstimate = {
  cloudMonthly: number;
  machines: number; // machines priced for the local option
  localCapex: number;
  localEnergyMonthly: number;
  localMaintenanceMonthly: number;
  localOpexMonthly: number;
  breakEvenMonth: number | null; // null when local never catches up
  cloudTotal: number; // over the evaluation period
  localTotal: number;
  series: { month: number; cloud: number; local: number }[];
};

export function estimateCosts(i: AdvisorInputs, memory = estimateMemory(i), workload = estimateWorkload(i)): CostEstimate {
  const cloudMonthly =
    (workload.inputTokensPerMonth / 1e6) * i.cloudInputPricePerM +
    (workload.outputTokensPerMonth / 1e6) * i.cloudOutputPricePerM;
  const machines = Number.isFinite(memory.machinesNeeded) ? Math.max(1, memory.machinesNeeded) : 1;
  const localCapex = machines * i.hardwareCostPerMachine;
  const localEnergyMonthly = (machines * i.powerWattsPerMachine * i.poweredHoursPerMonth * i.energyPricePerKWh) / 1000;
  const localMaintenanceMonthly = (localCapex * i.maintenancePctPerYear) / 100 / 12;
  const localOpexMonthly = localEnergyMonthly + localMaintenanceMonthly + i.opsCostPerMonth;
  const monthlySavings = cloudMonthly - localOpexMonthly;
  const breakEvenMonth = monthlySavings > 0 ? Math.ceil(localCapex / monthlySavings) : null;
  const months = Math.max(1, Math.round(i.evaluationMonths));
  const series = Array.from({ length: months + 1 }, (_, m) => ({
    month: m,
    cloud: cloudMonthly * m,
    local: localCapex + localOpexMonthly * m,
  }));
  return {
    cloudMonthly,
    machines,
    localCapex,
    localEnergyMonthly,
    localMaintenanceMonthly,
    localOpexMonthly,
    breakEvenMonth,
    cloudTotal: cloudMonthly * months,
    localTotal: localCapex + localOpexMonthly * months,
    series,
  };
}

export type OptionId = "single" | "multi" | "hybrid" | "cloud";
export type OptionStatus = "suggested" | "viable" | "caution" | "excluded";

export type Recommendation = {
  primary: OptionId | "resize";
  headline: string;
  options: { id: OptionId; label: string; status: OptionStatus; note: string }[];
  considerations: string[];
};

const optionLabels: Record<OptionId, string> = {
  single: "Single machine",
  multi: "Several machines",
  hybrid: "Hybrid",
  cloud: "Cloud",
};

export function recommend(i: AdvisorInputs): Recommendation {
  const memory = estimateMemory(i);
  const workload = estimateWorkload(i);
  const costs = estimateCosts(i, memory, workload);
  const nodes = memory.machinesNeeded;
  const fitsLocal = memory.fitsSingleMachine || nodes <= i.maxMachines;
  const localCheaper = fitsLocal && costs.localTotal < costs.cloudTotal;
  const cloudAllowed = i.privacy !== "on-premises";
  const considerations: string[] = [];

  const status = {} as Record<OptionId, { status: OptionStatus; note: string }>;
  status.single = memory.fitsSingleMachine
    ? { status: "viable", note: `Needs about ${round1(memory.totalGB)} GB of ${round1(memory.usablePerMachineGB)} GB usable.` }
    : { status: "excluded", note: `Needs about ${round1(memory.totalGB)} GB; one machine has ${round1(memory.usablePerMachineGB)} GB usable.` };
  status.multi = memory.fitsSingleMachine
    ? { status: "caution", note: "Not needed for memory. Extra machines could still serve more people at once by running separate copies of the model." }
    : nodes <= i.maxMachines
      ? memory.mode === "replicas"
        ? { status: "viable", note: `About ${nodes} machines, each running its own copy of the model and serving about ${memory.requestsPerMachine} requests at once. No model splitting needed.` }
        : { status: "viable", note: `About ${nodes} machines by memory alone, with one model split across them. That adds network traffic on every token.` }
      : { status: "excluded", note: `About ${Number.isFinite(nodes) ? nodes : "too many"} machines needed; you allowed ${i.maxMachines}.` };
  status.cloud = cloudAllowed
    ? { status: localCheaper ? "caution" : "viable", note: `About ${money(costs.cloudMonthly)} a month at the prices entered.` }
    : { status: "excluded", note: "Your privacy setting requires data to stay on premises." };
  status.hybrid =
    i.privacy === "on-premises"
      ? { status: "excluded", note: "Hybrid sends some requests off site, which your privacy setting rules out." }
      : { status: "viable", note: "Keep sensitive requests on local hardware and send general or overflow requests to a cloud provider that meets your requirements." };

  let primary: Recommendation["primary"];
  let headline: string;
  if (i.privacy === "on-premises") {
    if (memory.fitsSingleMachine) primary = "single";
    else if (nodes <= i.maxMachines) primary = "multi";
    else primary = "resize";
  } else if (i.privacy === "sensitive") {
    if (fitsLocal && localCheaper) primary = memory.fitsSingleMachine ? "single" : "multi";
    else primary = "hybrid";
  } else {
    primary = localCheaper ? (memory.fitsSingleMachine ? "single" : "multi") : "cloud";
  }

  if (primary === "resize") {
    headline =
      "This workload doesn’t fit the local hardware you allowed. Try a smaller model, stronger quantization, a shorter context, fewer simultaneous requests, or more machines.";
  } else {
    status[primary] = { ...status[primary], status: "suggested" };
    headline = {
      single: "A single machine looks sufficient for memory, and local costs compare well over this period.",
      multi:
        memory.mode === "replicas"
          ? "The model fits on one machine, but not every simultaneous conversation does. Several machines, each with its own copy, can carry the load."
          : "The model itself needs more memory than one machine has. Splitting it across machines can work, with real speed tradeoffs.",
      hybrid: "A hybrid setup balances privacy and cost: local for sensitive work, cloud for the rest.",
      cloud: "At this usage, cloud inference looks more economical than buying hardware.",
    }[primary];
    if (i.privacy === "on-premises" && !localCheaper && cloudAllowed === false)
      considerations.push("Cloud would cost less at these prices, but your privacy setting keeps it off the table.");
  }

  if (memory.mode === "replicas" && nodes <= i.maxMachines)
    considerations.push(
      "Each machine runs its own copy of the model, so a load balancer spreads requests across them. One machine failing reduces capacity instead of stopping the service.",
    );
  if (memory.mode === "split" && nodes <= i.maxMachines)
    considerations.push(
      "Several machines don’t behave like one machine with combined memory. Splitting a model sends data over the network between machines on every token, which lowers speed. Measure before committing.",
    );
  if (memory.kvCacheGB > memory.weightsGB)
    considerations.push(
      "Most of the memory goes to the context cache, not the model. Shorter contexts, fewer simultaneous requests, or a quantized cache would cut it sharply.",
    );
  if (workload.averageConcurrent > 0 && workload.averageConcurrent < i.peakConcurrent * 0.15)
    considerations.push(
      `Demand is bursty: about ${round1(workload.averageConcurrent)} requests run at once on average versus ${i.peakConcurrent} at peak. Local hardware sized for peak will sit idle much of the day.`,
    );
  if (costs.breakEvenMonth !== null && costs.breakEvenMonth > i.evaluationMonths)
    considerations.push(
      `Local hardware would pay for itself in about ${costs.breakEvenMonth} months, longer than the ${i.evaluationMonths} month period you set.`,
    );
  if (costs.breakEvenMonth === null && fitsLocal)
    considerations.push("Local running costs exceed the cloud bill at these prices, so local hardware never pays for itself on cost alone.");
  considerations.push(
    `At peak, the system must generate about ${Math.round(workload.peakOutputTokensPerSecond)} tokens per second in total. Compare that with benchmarks on your own hardware and runtime before deciding.`,
  );

  return {
    primary,
    headline,
    options: (Object.keys(optionLabels) as OptionId[]).map((id) => ({ id, label: optionLabels[id], ...status[id] })),
    considerations,
  };
}

export function round1(n: number) {
  return Math.round(n * 10) / 10;
}

export function money(n: number) {
  if (!Number.isFinite(n)) return "n/a";
  if (Math.abs(n) >= 1e6) return `$${round1(n / 1e6)}M`;
  if (Math.abs(n) >= 10000) return `$${Math.round(n / 1000)}K`;
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

export function tokens(n: number) {
  if (n >= 1e9) return `${round1(n / 1e9)}B`;
  if (n >= 1e6) return `${round1(n / 1e6)}M`;
  if (n >= 1e3) return `${round1(n / 1e3)}K`;
  return String(Math.round(n));
}
