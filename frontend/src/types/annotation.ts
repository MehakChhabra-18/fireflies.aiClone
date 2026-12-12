/** Transcript highlight and comment contracts. */

export interface AnnotationSegment {
  id: string;
  sequence: number;
  speakerName: string;
  startSeconds: number;
  endSeconds: number;
  text: string;
  timestampsEstimated: boolean;
}

export interface Annotation {
  id: string;
  meetingId: string;
  segmentId: string;
  userId: string;
  isHighlighted: boolean;
  comment: string | null;
  segment: AnnotationSegment;
  createdAt: string;
  updatedAt: string;
}

export interface AnnotationListResponse {
  meetingId: string;
  total: number;
  items: Annotation[];
}

export interface AnnotationCreateInput {
  segmentId: string;
  isHighlighted?: boolean;
  comment?: string | null;
}

export interface AnnotationUpdateInput {
  isHighlighted?: boolean;
  comment?: string | null;
}
