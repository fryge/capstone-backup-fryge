declare module "density-clustering" {
  export class DBSCAN {
    run(
      dataset: number[][],
      eps: number,
      minPts: number,
      distanceFunction?: (a: number[], b: number[]) => number
    ): number[][];
  }
}
