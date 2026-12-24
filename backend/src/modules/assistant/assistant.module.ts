import { Module } from '@nestjs/common';
import {
  ASSISTANT_HOST_ADAPTER,
  ASSISTANT_SDK_LOADER,
} from './opencode/assistant-host.adapter';
import {
  OpenCodeHostAdapter,
  loadOpenCodeSdk,
} from './opencode/opencode-host.adapter';

@Module({
  providers: [
    { provide: ASSISTANT_SDK_LOADER, useValue: loadOpenCodeSdk },
    OpenCodeHostAdapter,
    { provide: ASSISTANT_HOST_ADAPTER, useExisting: OpenCodeHostAdapter },
  ],
  exports: [ASSISTANT_HOST_ADAPTER],
})
export class AssistantModule {}
