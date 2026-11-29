"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import { observePromise } from "@/lib/async";
import {
  type ConfigResourceDetail,
  useConfigDetail,
  useConfigResources,
} from "@/lib/hooks/use-config";
import {
  getCardsForCategory,
  SETTINGS_CATEGORIES,
  type SettingsCardMeta,
  type SettingsCategoryId,
} from "@/lib/settings/catalog";
import { SETTINGS_TEXT_COPY } from "@/lib/settings/copy";
import {
  type CardDraftController,
  ensureAllCardsRegistered,
  getRegisteredSettingsCard,
  getRequiredResourceIdsForCategory,
  setCardRegistryInitializer,
} from "@/components/config/card-registry";
import { CategorySwitchModal } from "@/components/config/category-switch-modal";
import { registerAllImplementedCards } from "@/components/config/cards/register-all";
import {
  BotInfoReadCard,
  CopyText,
  FavorabilityReadCard,
} from "@/components/config/cards/bot-basics-read-cards";
import styles from "@/components/config/settings.module.css";

/** Decide whether switching category should switch immediately or prompt. */
export function evaluateCategorySwitchRequest(
  activeCategoryId: SettingsCategoryId,
  targetCategoryId: SettingsCategoryId,
  controllers: readonly CardDraftController[],
): {
  readonly shouldPrompt: boolean;
  readonly nextCategoryId: SettingsCategoryId;
  readonly pendingCategoryId: SettingsCategoryId | null;
} {
  if (targetCategoryId === activeCategoryId) {
    return {
      shouldPrompt: false,
      nextCategoryId: activeCategoryId,
      pendingCategoryId: null,
    };
  }

  const hasDirty = controllers.some((controller) => controller.isDirty);
  if (hasDirty) {
    return {
      shouldPrompt: true,
      nextCategoryId: activeCategoryId,
      pendingCategoryId: targetCategoryId,
    };
  }

  return {
    shouldPrompt: false,
    nextCategoryId: targetCategoryId,
    pendingCategoryId: null,
  };
}

/** Discard all dirty card drafts and return the target category. */
export function executeCategorySwitchDiscard(
  targetCategoryId: SettingsCategoryId,
  controllers: readonly CardDraftController[],
): { readonly nextCategoryId: SettingsCategoryId } {
  for (const controller of controllers) {
    if (controller.isDirty) {
      controller.discard();
    }
  }
  return { nextCategoryId: targetCategoryId };
}

/**
 * Attempt to save all dirty cards sequentially before switching category.
 * Switches ONLY when every dirty controller's save() returns true.
 */
export async function executeCategorySwitchSave(
  activeCategoryId: SettingsCategoryId,
  targetCategoryId: SettingsCategoryId,
  controllers: readonly CardDraftController[],
): Promise<{
  readonly switched: boolean;
  readonly nextCategoryId: SettingsCategoryId;
}> {
  for (const controller of controllers) {
    if (!controller.isDirty) {
      continue;
    }
    const ok = await controller.save();
    if (!ok) {
      return {
        switched: false,
        nextCategoryId: activeCategoryId,
      };
    }
  }

  return {
    switched: true,
    nextCategoryId: targetCategoryId,
  };
}

export function ConfigPage() {
  setCardRegistryInitializer(registerAllImplementedCards);
  ensureAllCardsRegistered();

  const [activeCategoryId, setActiveCategoryId] =
    useState<SettingsCategoryId>("C01");
  const [pendingCategoryId, setPendingCategoryId] =
    useState<SettingsCategoryId | null>(null);
  const [isSwitchSaving, setIsSwitchSaving] = useState(false);
  const draftControllersRef = useRef<Map<string, CardDraftController>>(new Map());

  const resourcesQuery = useConfigResources();
  const requiredResourceIds = useMemo(
    () => getRequiredResourceIdsForCategory(activeCategoryId),
    [activeCategoryId],
  );

  // Bounded category resource reads (at most 4 generic resources in C05).
  const detailQuery0 = useConfigDetail(requiredResourceIds[0] ?? null);
  const detailQuery1 = useConfigDetail(requiredResourceIds[1] ?? null);
  const detailQuery2 = useConfigDetail(requiredResourceIds[2] ?? null);
  const detailQuery3 = useConfigDetail(requiredResourceIds[3] ?? null);

  const activeDetailQueries = useMemo(
    () =>
      [detailQuery0, detailQuery1, detailQuery2, detailQuery3].slice(
        0,
        requiredResourceIds.length,
      ),
    [detailQuery0, detailQuery1, detailQuery2, detailQuery3, requiredResourceIds.length],
  );

  const detailsByResourceId = useMemo(() => {
    const map: Record<string, ConfigResourceDetail | undefined> = {};
    requiredResourceIds.forEach((resourceId, index) => {
      map[resourceId] = activeDetailQueries[index]?.data;
    });
    return map;
  }, [activeDetailQueries, requiredResourceIds]);

  const isLoading =
    (requiredResourceIds.length > 0 &&
      resourcesQuery.isPending &&
      !resourcesQuery.data) ||
    activeDetailQueries.some((query) => query.isPending && !query.data);

  const hasLoadError =
    (requiredResourceIds.length > 0 &&
      resourcesQuery.isError &&
      !resourcesQuery.data) ||
    activeDetailQueries.some((query) => query.isError && !query.data);

  const handleReload = useCallback(() => {
    observePromise(resourcesQuery.refetch());
    for (const query of activeDetailQueries) {
      observePromise(query.refetch());
    }
  }, [activeDetailQueries, resourcesQuery]);

  const registerDraftController = useCallback(
    (controller: CardDraftController) => {
      draftControllersRef.current.set(controller.cardId, controller);
      return () => {
        draftControllersRef.current.delete(controller.cardId);
      };
    },
    [],
  );

  const handleSelectCategory = useCallback(
    (targetCategoryId: SettingsCategoryId) => {
      const controllers = Array.from(draftControllersRef.current.values());
      const decision = evaluateCategorySwitchRequest(
        activeCategoryId,
        targetCategoryId,
        controllers,
      );
      if (decision.shouldPrompt) {
        setPendingCategoryId(decision.pendingCategoryId);
        return;
      }
      setActiveCategoryId(decision.nextCategoryId);
    },
    [activeCategoryId],
  );

  const handleCancelSwitch = useCallback(() => {
    if (isSwitchSaving) {
      return;
    }
    setPendingCategoryId(null);
  }, [isSwitchSaving]);

  const handleDiscardAndSwitch = useCallback(() => {
    if (isSwitchSaving || !pendingCategoryId) {
      return;
    }
    const controllers = Array.from(draftControllersRef.current.values());
    const outcome = executeCategorySwitchDiscard(pendingCategoryId, controllers);
    setPendingCategoryId(null);
    setActiveCategoryId(outcome.nextCategoryId);
  }, [isSwitchSaving, pendingCategoryId]);

  const handleSaveAndSwitch = useCallback(async () => {
    if (isSwitchSaving || !pendingCategoryId) {
      return;
    }
    setIsSwitchSaving(true);
    try {
      const controllers = Array.from(draftControllersRef.current.values());
      const outcome = await executeCategorySwitchSave(
        activeCategoryId,
        pendingCategoryId,
        controllers,
      );
      setPendingCategoryId(null);
      if (outcome.switched) {
        setActiveCategoryId(outcome.nextCategoryId);
      }
    } finally {
      setIsSwitchSaving(false);
    }
  }, [activeCategoryId, isSwitchSaving, pendingCategoryId]);

  const activeCategory = useMemo(
    () =>
      SETTINGS_CATEGORIES.find((cat) => cat.id === activeCategoryId) ??
      SETTINGS_CATEGORIES[0],
    [activeCategoryId],
  );

  const activeCards = useMemo(
    () => getCardsForCategory(activeCategory.id),
    [activeCategory.id],
  );

  return (
    <div className={styles.settingsPage} data-settings-page>
      <header className={styles.pageHead}>
        <h1 className={styles.pageTitle}>{SETTINGS_TEXT_COPY.G01}</h1>
      </header>

      <div className={styles.mobileCategoriesWrap}>
        <select
          className={styles.mobileCategories}
          aria-label={SETTINGS_TEXT_COPY["settings.category-label"]}
          value={activeCategory.id}
          onChange={(event) =>
            handleSelectCategory(event.target.value as SettingsCategoryId)
          }
        >
          {SETTINGS_CATEGORIES.map((category) => (
            <option key={category.id} value={category.id}>
              {SETTINGS_TEXT_COPY[category.titleKey]}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.layout}>
        <nav
          className={styles.categories}
          aria-label={SETTINGS_TEXT_COPY.G02}
        >
          <div className={styles.navCaption}>{SETTINGS_TEXT_COPY.G02}</div>
          {SETTINGS_CATEGORIES.map((category) => {
            const isActive = category.id === activeCategory.id;
            return (
              <button
                key={category.id}
                type="button"
                className={`${styles.categoryBtn}${isActive ? ` ${styles.categoryBtnActive}` : ""}`}
                data-category-id={category.id}
                aria-current={isActive ? "page" : undefined}
                onClick={() => handleSelectCategory(category.id)}
              >
                <span>{SETTINGS_TEXT_COPY[category.titleKey]}</span>
              </button>
            );
          })}
        </nav>

        <section
          className={styles.content}
          data-category-section={activeCategory.id}
        >
          <div className={styles.categoryHead}>
            <div>
              <h2 className={styles.categoryTitle}>
                {SETTINGS_TEXT_COPY[activeCategory.titleKey]}
              </h2>
              <p className={styles.categoryDescription}>
                <CopyText
                  text={SETTINGS_TEXT_COPY[activeCategory.descriptionKey]}
                />
              </p>
            </div>
          </div>

          {hasLoadError ? (
            <div className={styles.errorBox} role="alert">
              <span className={styles.statusError}>
                {SETTINGS_TEXT_COPY["settings.load-failed"]}
              </span>
              <button
                type="button"
                className={styles.reloadBtn}
                onClick={handleReload}
              >
                {SETTINGS_TEXT_COPY["settings.reload"]}
              </button>
            </div>
          ) : isLoading ? (
            <div className={styles.loadingBox} role="status">
              <span className={styles.statusText}>
                {SETTINGS_TEXT_COPY["settings.loading"]}
              </span>
            </div>
          ) : (
            activeCards.map((card) => (
              <SettingsCardSlot
                key={card.id}
                card={card}
                detailsByResourceId={detailsByResourceId}
                registerDraftController={registerDraftController}
              />
            ))
          )}
        </section>
      </div>

      <CategorySwitchModal
        open={pendingCategoryId !== null}
        isSaving={isSwitchSaving}
        onCancel={handleCancelSwitch}
        onDiscardAndSwitch={handleDiscardAndSwitch}
        onSaveAndSwitch={handleSaveAndSwitch}
      />
    </div>
  );
}

function SettingsCardSlot({
  card,
  detailsByResourceId,
  registerDraftController,
}: {
  card: SettingsCardMeta;
  detailsByResourceId: Readonly<
    Record<string, ConfigResourceDetail | undefined>
  >;
  registerDraftController: (controller: CardDraftController) => () => void;
}) {
  const registered = getRegisteredSettingsCard(card.id);
  if (registered) {
    return registered({ card, detailsByResourceId, registerDraftController });
  }

  if (card.id === "bot-info" && detailsByResourceId.komari_context) {
    return <BotInfoReadCard detail={detailsByResourceId.komari_context} />;
  }

  if (card.id === "favorability" && detailsByResourceId.user_data) {
    return <FavorabilityReadCard detail={detailsByResourceId.user_data} />;
  }

  return (
    <article
      className={styles.card}
      data-card-id={card.id}
      data-card-availability="pending"
    >
      <div className={styles.cardHead}>
        <h3 className={styles.cardTitle}>
          {SETTINGS_TEXT_COPY[card.titleKey]}
        </h3>
      </div>
      <p className={styles.cardDescription}>
        <CopyText text={SETTINGS_TEXT_COPY[card.descriptionKey]} />
      </p>
      <p className={styles.statusText}>此分组尚未接入编辑能力。</p>
    </article>
  );
}
