import type {
  CreateReadingDTO,
  ListReadingsDTO,
  ReadingResponseDTO,
  UpdateReadingDTO,
} from "../dtos/reading.dto";

export interface ICreateReadingUseCase {
  execute(dto: CreateReadingDTO): Promise<ReadingResponseDTO>;
}

export interface IListReadingsUseCase {
  execute(dto: ListReadingsDTO): Promise<ReadingResponseDTO[]>;
}

export interface IGetReadingByIdUseCase {
  execute(readingId: string, userId: string): Promise<ReadingResponseDTO>;
}

export interface IUpdateReadingUseCase {
  execute(dto: UpdateReadingDTO): Promise<ReadingResponseDTO>;
}

export interface IDeleteReadingUseCase {
  execute(readingId: string, userId: string): Promise<void>;
}
