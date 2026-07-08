import 'mongoose';
import { PipelineStage } from 'mongoose';
import { IPaginationResult } from '@/features/pagination/types/pagination.types';
import { IPaginationPluginOptions } from '@/features/pagination/types/pagination.types';

declare module "mongoose" {

    export interface Model<T = any> {
        paginate<R = T>(pipeline: PipelineStage[], options: IPaginationPluginOptions): Promise<IPaginationResult<R>>;

    }
}