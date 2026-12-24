import { Module } from '@nestjs/common';
import { AssetsSearchService } from '../assets/assets-search.service';
import { AssetsModule } from '../assets/assets.module';
import { AssetsService } from '../assets/assets.service';
import { CategoriesModule } from '../categories/categories.module';
import { CategoriesService } from '../categories/categories.service';
import { DashboardModule } from '../dashboard/dashboard.module';
import { DashboardService } from '../dashboard/dashboard.service';
import { AssistantConversationsController } from './controllers/assistant-conversations.controller';
import { AssistantMemoryController } from './controllers/assistant-memory.controller';
import { AssistantPendingActionsController } from './controllers/assistant-pending-actions.controller';
import { AssistantSseController } from './controllers/assistant-sse.controller';
import {
  ASSISTANT_HOST_ADAPTER,
  ASSISTANT_SDK_LOADER,
} from './opencode/assistant-host.adapter';
import {
  OpenCodeHostAdapter,
  loadOpenCodeSdk,
} from './opencode/opencode-host.adapter';
import { AssistantConversationsService } from './services/assistant-conversations.service';
import { AssistantMemoryService } from './services/assistant-memory.service';
import { AssistantMessagesService } from './services/assistant-messages.service';
import { AssistantPendingActionsService } from './services/assistant-pending-actions.service';
import {
  ASSISTANT_TOOL_BRIDGE,
  AssistantTurnService,
  createAssistantTurnToolBridge,
} from './services/assistant-turn.service';

@Module({
  imports: [AssetsModule, CategoriesModule, DashboardModule],
  controllers: [
    AssistantMemoryController,
    AssistantConversationsController,
    AssistantPendingActionsController,
    AssistantSseController,
  ],
  providers: [
    { provide: ASSISTANT_SDK_LOADER, useValue: loadOpenCodeSdk },
    OpenCodeHostAdapter,
    { provide: ASSISTANT_HOST_ADAPTER, useExisting: OpenCodeHostAdapter },
    AssistantMemoryService,
    AssistantConversationsService,
    AssistantMessagesService,
    AssistantPendingActionsService,
    {
      provide: ASSISTANT_TOOL_BRIDGE,
      inject: [
        AssetsService,
        AssetsSearchService,
        CategoriesService,
        DashboardService,
        AssistantMemoryService,
        AssistantPendingActionsService,
      ],
      useFactory: (
        assetsService: AssetsService,
        assetsSearchService: AssetsSearchService,
        categoriesService: CategoriesService,
        dashboardService: DashboardService,
        memoryService: AssistantMemoryService,
        pendingActionsService: AssistantPendingActionsService,
      ) =>
        createAssistantTurnToolBridge({
          assetsService,
          assetsSearchService,
          categoriesService,
          dashboardService,
          memoryService,
          pendingActionsService,
        }),
    },
    AssistantTurnService,
  ],
  exports: [
    ASSISTANT_HOST_ADAPTER,
    AssistantMemoryService,
    AssistantConversationsService,
    AssistantMessagesService,
    AssistantPendingActionsService,
    AssistantTurnService,
  ],
})
export class AssistantModule {}
