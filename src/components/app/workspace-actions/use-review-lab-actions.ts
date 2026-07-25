import { useCallback } from "react";

import type { WorkspaceActionDependencies } from "@/components/app/workspace-actions/types";
import {
  annotationSchema,
  experimentSchema,
  personalSloSchema,
  weeklyReviewSchema,
  type AIAuditEvent,
  type Annotation,
  type AnnotationDraft,
  type Experiment,
  type ExperimentDraft,
  type PersonalSlo,
  type PersonalSloDraft,
  type WeeklyReview,
} from "@/domain";

export function useReviewLabActions({
  dispatch,
  stateRef,
  now,
  idFactory,
}: WorkspaceActionDependencies) {
  const addAnnotation = useCallback(
    (draft: AnnotationDraft) => {
      const timestamp = now().toISOString();
      const annotation = annotationSchema.parse({
        schemaVersion: 1,
        id: idFactory("annotation"),
        ownerId: stateRef.current.profile.id,
        ...draft,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      dispatch({ type: "annotation/add", annotation });
      return annotation;
    },
    [dispatch, idFactory, now, stateRef],
  );
  const updateAnnotation = useCallback(
    (annotationId: string, patch: Partial<Annotation>) =>
      dispatch({
        type: "annotation/update",
        annotationId,
        patch,
        updatedAt: now().toISOString(),
      }),
    [dispatch, now],
  );
  const deleteAnnotation = useCallback(
    (annotationId: string) =>
      dispatch({ type: "annotation/delete", annotationId }),
    [dispatch],
  );
  const saveWeeklyReview = useCallback(
    (review: WeeklyReview) =>
      dispatch({
        type: "review/upsert",
        review: weeklyReviewSchema.parse(review),
      }),
    [dispatch],
  );
  const addExperiment = useCallback(
    (draft: ExperimentDraft) => {
      const timestamp = now().toISOString();
      const experiment = experimentSchema.parse({
        schemaVersion: 1,
        id: idFactory("experiment"),
        ownerId: stateRef.current.profile.id,
        ...draft,
        status: "planned",
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      dispatch({ type: "experiment/add", experiment });
      return experiment;
    },
    [dispatch, idFactory, now, stateRef],
  );
  const updateExperiment = useCallback(
    (experimentId: string, patch: Partial<Experiment>) =>
      dispatch({
        type: "experiment/update",
        experimentId,
        patch,
        updatedAt: now().toISOString(),
      }),
    [dispatch, now],
  );
  const addSlo = useCallback(
    (draft: PersonalSloDraft) => {
      const timestamp = now().toISOString();
      const slo = personalSloSchema.parse({
        schemaVersion: 1,
        id: idFactory("slo"),
        ownerId: stateRef.current.profile.id,
        ...draft,
        active: true,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      dispatch({ type: "slo/add", slo });
      return slo;
    },
    [dispatch, idFactory, now, stateRef],
  );
  const updateSlo = useCallback(
    (sloId: string, patch: Partial<PersonalSlo>) =>
      dispatch({
        type: "slo/update",
        sloId,
        patch,
        updatedAt: now().toISOString(),
      }),
    [dispatch, now],
  );
  const deleteSlo = useCallback(
    (sloId: string) => dispatch({ type: "slo/delete", sloId }),
    [dispatch],
  );
  const appendAIAudit = useCallback(
    (event: Omit<AIAuditEvent, "id" | "occurredAt">) =>
      dispatch({
        type: "ai-audit/add",
        event: {
          ...event,
          id: idFactory("ai-audit"),
          occurredAt: now().toISOString(),
        },
      }),
    [dispatch, idFactory, now],
  );
  return {
    addAnnotation,
    updateAnnotation,
    deleteAnnotation,
    saveWeeklyReview,
    addExperiment,
    updateExperiment,
    addSlo,
    updateSlo,
    deleteSlo,
    appendAIAudit,
  };
}
