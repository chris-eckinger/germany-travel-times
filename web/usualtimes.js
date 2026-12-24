// Made by prototype/fit_usual.mjs. How long trips between towns of one country usually take, Mon–Thu between 6 and 22 h: the middle time by distance (straight line),
// and how far the towns lie from it (time divided by the usual one, at the shares below). null: too few towns at that distance.
export const KILOMETRES = [10,15,25,40,60,90,130,180,250,350,500,700,900];
export const SHARES = [0.01,0.02,0.05,0.075,0.1,0.9,0.925,0.95,0.98,0.99];
// At RARE of the towns more of the time is waiting for the departure (wait) or walking at the town's end (walk) than these shares; and the last trip that gets there the same day leaves before these
// minutes of the day (leave).
export const RARE = [0.2,0.15,0.1,0.05,0.02];
export const USUAL = {
  "belgium": {"minutes":[57,73,83,109,142,183,256,319,414,null,null,null,null],"spread":[0.62,0.64,0.68,0.71,0.75,1.26,1.29,1.34,1.43,1.56],"wait":[0.14,0.15,0.17,0.19,0.22],"walk":[0.13,0.15,0.17,0.2,0.26],"leave":[1343,1322,1288,1252,1202]},
  "czechia": {"minutes":[null,null,76,105,143,210,269,319,368,null,null,null,null],"spread":[0.6,0.62,0.71,0.75,0.78,1.33,1.37,1.41,1.6,1.62],"wait":[0.16,0.17,0.18,0.2,0.23],"walk":[0.08,0.1,0.11,0.15,0.18],"leave":null},
  "denmark": {"minutes":[40,48,59,78,108,153,234,308,392,null,null,null,null],"spread":[0.52,0.58,0.64,0.66,0.71,1.37,1.45,1.59,1.88,2.01],"wait":[0.17,0.18,0.19,0.21,0.25],"walk":[0.11,0.14,0.17,0.21,0.27],"leave":null},
  "estonia": {"minutes":[null,null,null,null,211,251,344,378,null,null,null,null,null],"spread":[0.53,0.54,0.57,0.6,0.7,1.38,1.41,1.45,1.5,1.67],"wait":[0.25,0.26,0.28,0.29,0.31],"walk":[0.14,0.17,0.22,0.29,0.31],"leave":null},
  "finland": {"minutes":[null,52,null,110,164,232,290,399,530,632,648,795,null],"spread":[0.44,0.48,0.53,0.57,0.6,1.44,1.49,1.59,1.84,2.06],"wait":[0.23,0.25,0.27,0.3,0.33],"walk":[0.29,0.33,0.37,0.42,0.48],"leave":[933,915,800,795,735]},
  "france": {"minutes":[62,70,96,129,151,218,280,335,385,484,557,637,null],"spread":[0.51,0.55,0.6,0.62,0.64,1.49,1.58,1.69,1.91,2.1],"wait":[0.15,0.16,0.17,0.19,0.22],"walk":[0.12,0.14,0.19,0.27,0.34],"leave":null},
  "germany": {"minutes":[null,null,null,null,156,203,252,298,365,434,532,723,null],"spread":[0.59,0.63,0.69,0.74,0.76,1.31,1.36,1.41,1.54,1.68],"wait":[0.11,0.12,0.13,0.16,0.18],"walk":[0.06,0.07,0.09,0.12,0.16],"leave":[911,911,875,791,791]},
  "great-britain": {"minutes":[null,null,83,105,138,151,194,256,323,421,532,711,null],"spread":[0.55,0.59,0.65,0.68,0.71,1.39,1.46,1.56,1.76,1.9],"wait":[0.13,0.13,0.15,0.17,0.19],"walk":[0.1,0.11,0.15,0.18,0.23],"leave":[1103,1073,1027,967,843]},
  "ireland": {"minutes":[null,73,95,131,192,243,303,366,484,645,null,null,null],"spread":[0.57,0.58,0.63,0.67,0.71,1.36,1.4,1.5,1.65,1.81],"wait":[0.17,0.18,0.2,0.24,0.31],"walk":[0.15,0.17,0.19,0.22,0.28],"leave":[1152,1143,1060,1032,920]},
  "latvia": {"minutes":[null,null,null,null,196,278,360,424,597,null,null,null,null],"spread":[0.52,0.55,0.58,0.62,0.68,1.52,1.61,1.82,1.91,1.96],"wait":[0.24,0.25,0.29,0.34,0.38],"walk":[0.15,0.17,0.2,0.26,0.3],"leave":null},
  "lithuania": {"minutes":[null,null,null,231,325,375,441,513,616,null,null,null,null],"spread":[0.44,0.55,0.67,0.7,0.74,1.29,1.32,1.35,1.44,1.48],"wait":[0.23,0.24,0.26,0.28,0.33],"walk":[0.27,0.29,0.34,0.4,0.44],"leave":null},
  "netherlands": {"minutes":[null,54,78,101,124,161,206,242,323,null,null,null,null],"spread":[0.66,0.7,0.75,0.77,0.79,1.41,1.47,1.56,1.73,2.08],"wait":[0.11,0.12,0.14,0.16,0.21],"walk":[0.09,0.1,0.13,0.17,0.21],"leave":[1305,1284,1248,1248,1248]},
  "norway": {"minutes":[null,null,null,80,null,147,375,525,531,709,1019,null,null],"spread":[0.52,0.55,0.63,0.68,0.71,1.39,1.43,1.55,1.7,1.78],"wait":[0.21,0.23,0.24,0.26,0.31],"walk":[0.06,0.08,0.09,0.12,0.18],"leave":null},
  "romania": {"minutes":[null,null,null,null,287,426,497,569,713,928,1193,null,null],"spread":[0.54,0.6,0.69,0.73,0.75,1.43,1.51,1.59,1.66,1.76],"wait":[0.21,0.23,0.25,0.29,0.31],"walk":[0.33,0.38,0.45,0.52,0.59],"leave":null},
  "slovakia": {"minutes":[null,null,null,125,180,243,339,422,435,567,null,null,null],"spread":[0.44,0.47,0.54,0.58,0.63,1.57,1.72,1.89,2.12,2.3],"wait":[0.21,0.22,0.24,0.28,0.32],"walk":[0.27,0.38,0.46,0.55,0.63],"leave":null},
  "slovenia": {"minutes":[null,null,null,111,197,262,363,495,null,null,null,null,null],"spread":[0.61,0.62,0.69,0.72,0.76,1.51,1.56,1.6,1.75,1.83],"wait":[0.2,0.21,0.22,0.24,0.25],"walk":[0.09,0.1,0.13,0.17,0.2],"leave":null},
  "spain": {"minutes":[null,null,79,116,157,246,385,533,533,550,643,831,null],"spread":[0.5,0.53,0.58,0.6,0.61,1.46,1.52,1.59,2.07,2.47],"wait":[0.16,0.18,0.19,0.22,0.25],"walk":[0.32,0.37,0.45,0.64,0.78],"leave":null},
  "sweden": {"minutes":[null,56,64,102,129,181,247,303,358,419,558,853,null],"spread":[0.56,0.59,0.67,0.7,0.72,1.41,1.49,1.57,1.75,1.96],"wait":[0.16,0.17,0.18,0.21,0.25],"walk":[0.05,0.06,0.08,0.12,0.17],"leave":[1010,1000,1000,880,736]}
};
