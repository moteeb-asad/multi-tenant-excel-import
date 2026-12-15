export type CleanRowStatus = "loaded" | "cleaned";

export type CleanRow = {
  row: number;
  status: CleanRowStatus;
  /** Plain-English note, set when a row was cleaned before loading. */
  why?: string;
  values: Record<string, string | number>;
};

export type Column = {
  key: string;
  align?: "right";
  mono?: boolean;
  format?: "bhd";
};
