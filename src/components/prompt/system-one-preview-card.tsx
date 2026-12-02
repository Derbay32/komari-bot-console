"use client";

import styles from "@/components/prompt/prompt.module.css";

const REPLY_SLOTS = [
  { label: "必须回应", key: "required" },
  { label: "可选参与", key: "optional" },
  { label: "保持静默", key: "silent" },
] as const;

const RETENTION_SLOTS = [
  { label: "记忆候选", key: "candidate" },
  { label: "普通噪声", key: "noise" },
] as const;

// 预留扩展位（后续支持）：
// 当前后端 /api/v2/komari-decision/* 仅提供只读健康快照与日志查询接口
// （health / decisions / decisions/{id} / decisions/{id}/body），尚未开放实时调用模型
// 执行模拟判定的接口。待后端补充模拟判定接口后，在此接入真实请求与置信度结果展示。
export function SystemOnePreviewCard() {
  return (
    <article
      className={`${styles.card} ${styles.sandboxCard}`}
      id="system-one-preview"
    >
      <div className={styles.cardHeader}>
        <div className={styles.cardIdentity}>
          <span className={styles.iconBadge} aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          </span>
          <div>
            <h3 className={styles.cardTitle}>判定效果预览</h3>
            <p className={`${styles.cardDesc} ${styles.cardDescTight}`}>
              输入测试群消息实时试跑判定结果。当前后端暂未开放模拟判定接口，此区域预留待后续支持。
            </p>
          </div>
        </div>
      </div>

      <div className={styles.sandboxInputRow}>
        <input
          type="text"
          className={styles.sandboxInput}
          aria-label="测试群消息"
          disabled
          placeholder="输入测试群消息，后端开放模拟接口后启用"
        />
        <button type="button" className={styles.secondaryBtn} disabled>
          模拟判定
        </button>
      </div>

      <div className={styles.sandboxResults}>
        <div className={styles.resultTile}>
          <div className={styles.resultHead}>
            <span className={styles.resultTitle}>回应资格</span>
            <span className={styles.resultBadge}>后续支持</span>
          </div>
          <div className={styles.probList}>
            {REPLY_SLOTS.map((item) => (
              <div key={item.key} className={styles.probRow}>
                <div className={styles.probTop}>
                  <span>
                    {item.label}{" "}
                    <span className={styles.mono}>{item.key}</span>
                  </span>
                  <strong className={styles.tabular}>--</strong>
                </div>
                <div className={styles.probTrack} aria-hidden="true">
                  <div className={styles.probFill} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.resultTile}>
          <div className={styles.resultHead}>
            <span className={styles.resultTitle}>记忆保留</span>
            <span className={styles.resultBadge}>后续支持</span>
          </div>
          <div className={styles.probList}>
            {RETENTION_SLOTS.map((item) => (
              <div key={item.key} className={styles.probRow}>
                <div className={styles.probTop}>
                  <span>
                    {item.label}{" "}
                    <span className={styles.mono}>{item.key}</span>
                  </span>
                  <strong className={styles.tabular}>--</strong>
                </div>
                <div className={styles.probTrack} aria-hidden="true">
                  <div className={styles.probFill} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.resultTile}>
          <div className={styles.resultHead}>
            <span className={styles.resultTitle}>群总结识别</span>
            <span className={styles.resultBadge}>后续支持</span>
          </div>
          <div className={styles.noulScoreBox}>
            <span className={`${styles.noulScoreNum} ${styles.tabular}`}>
              --
            </span>
            <span className={styles.noulScoreLabel}>Noul 命题概率</span>
          </div>
          <div
            className={`${styles.probTrack} ${styles.probTrackTall}`}
            aria-hidden="true"
          >
            <div className={styles.probFill} />
          </div>
        </div>
      </div>
    </article>
  );
}
