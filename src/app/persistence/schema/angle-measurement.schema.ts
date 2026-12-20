import * as z from 'zod';
import { IdSchema } from './id.schema';
import { json } from '@persistence/schema/json.schema';

export const AngleMeasurementSchema = z.object({
  id: IdSchema,
  mediaId: IdSchema,
  exerciseLogId: IdSchema,
  angle: z.number(),
  landmarks: json(
    z.array(
      z.object({
        point: z.object({
          x: z.number(),
          y: z.number(),
        })
      }),
    ),
  ),
});

export type AngleMeasurementDto = z.infer<typeof AngleMeasurementSchema>;
