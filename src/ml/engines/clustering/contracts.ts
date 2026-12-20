export interface ClusteringDataset { readonly task: 'clustering'; readonly id: string; readonly featureNames: readonly string[]; readonly vectors: readonly (readonly number[])[]; readonly target?: never; readonly labels?: never }
export interface ClusteringInput { readonly task: 'clustering'; readonly vector: readonly number[] }
export interface KMeansConfiguration { readonly clusters: number; readonly maxIterations: number; readonly tolerance: number; readonly seed: number }
