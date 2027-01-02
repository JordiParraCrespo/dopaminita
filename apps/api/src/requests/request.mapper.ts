import { Injectable } from '@nestjs/common';
import type { RequestOrmEntity } from './database/request.orm-entity';
import type { RequestAnswerOrmEntity } from './database/request-answer.orm-entity';
import { RequestEntity } from './domain/request.entity';

@Injectable()
export class RequestMapper {
  toPersistence(request: RequestEntity): RequestOrmEntity {
    const { answers: _, ...row } = request.getProps();
    return row;
  }

  toAnswerRows(request: RequestEntity): RequestAnswerOrmEntity[] {
    return request.answers.map((answer) => ({ requestId: request.id, ...answer }));
  }

  toDomain(
    { id, createdAt, updatedAt, ...props }: RequestOrmEntity,
    answers: readonly RequestAnswerOrmEntity[],
  ): RequestEntity {
    return RequestEntity.create({
      id,
      createdAt,
      updatedAt,
      props: { ...props, answers: answers.map(({ requestId: _, ...answer }) => answer) },
    });
  }
}
