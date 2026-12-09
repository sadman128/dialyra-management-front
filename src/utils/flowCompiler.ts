export interface CompilerDtmfAction {
  id: string;
  key: string;
  businessAction: string;
  nextStep: string;
  messageType: string;
  message: string;
  audioId?: string;
  language?: string;
  voice?: string;
  provider?: string;
  departmentId?: string | number;
  targetDepartmentId?: string | number;
}

export interface CompilerMenuNode {
  id: string;
  name: string;
  isStartMenu: boolean;
  msgType: string;
  instructionMsg: string;
  instructionAudioId?: string;
  instructionLang?: string;
  instructionVoice?: string;
  instructionProvider?: string;
  audioId?: string;
  maxDigits?: number;
  timeoutSeconds?: number;
  maxInvalidRetries?: number;
  maxTimeoutRetries?: number;
  dtmfActions: CompilerDtmfAction[];
  invalidMsgType?: string;
  invalidMsg?: string;
  invalidAudioId?: string;
  invalidLang?: string;
  invalidVoice?: string;
  invalidProvider?: string;
  afterMaxInvalidAction?: string;
  timeoutMsgType?: string;
  timeoutMsg?: string;
  timeoutAudioId?: string;
  timeoutNextStep?: string;
  transferTimeoutMsgType?: string;
  transferTimeoutMsg?: string;
  transferTimeoutAudioId?: string;
  transferTimeoutNextStep?: string;
  transferFailedMsgType?: string;
  transferFailedMsg?: string;
  transferFailedAudioId?: string;
  transferFailedNextStep?: string;
}

export interface CompiledGraphNode {
  node_key: string;
  node_type: "play_audio" | "say_text" | "gather_input" | "set_variable" | "transfer_call" | "hangup";
  name: string;
  is_start: boolean;
  configText: string;
}

export interface CompiledGraphEdge {
  source_key: string;
  target_key: string;
  condition_type:
    | "always"
    | "dtmf"
    | "invalid_input"
    | "timeout"
    | "transfer_connected"
    | "transfer_failed"
    | "transfer_timeout";
  condition_value: string;
  priority: number;
}

export function normalizeTtsConfig(params: {
  text?: string;
  language?: string;
  provider?: string;
  voice?: string;
}): {
  text: string;
  provider: string;
  provider_variant?: string;
  language: string;
  voice: string;
} {
  const rawLang = String(params.language || "").trim().toLowerCase();
  const language =
    rawLang === "bn" || rawLang.includes("bangla") || rawLang.includes("bengali") ? "bn" : "en";

  const rawProvider = String(params.provider || "").trim().toLowerCase();
  let provider = "google";
  if (rawProvider.includes("openai")) provider = "openai";
  else if (rawProvider.includes("elevenlabs")) provider = "elevenlabs";
  else if (rawProvider && !rawProvider.includes("google")) provider = rawProvider;

  const rawVoice = String(params.voice || "").trim();
  const voiceLower = rawVoice.toLowerCase();
  let voice = rawVoice;
  if (!voice || voiceLower === "standard voice" || voiceLower === "default") {
    if (provider === "google") voice = "gtts:free";
    else if (provider === "openai") voice = "alloy";
    else if (provider === "elevenlabs") voice = "JBFqnCBsd6RMkjVDRZzb";
    else voice = "gtts:free";
  }

  const out: {
    text: string;
    provider: string;
    provider_variant?: string;
    language: string;
    voice: string;
  } = {
    text: String(params.text || ""),
    provider,
    language,
    voice,
  };

  if (provider === "google") {
    out.provider_variant = voice.startsWith("gemini-tts:") ? "gemini-tts" : "gtts";
  }

  return out;
}

export function compileMenusToGraph(params: {
  menus: CompilerMenuNode[];
  audioAssets?: Array<{ id: string | number }>;
  departments?: Array<{ id: string | number; name: string; metadata?: { queue_number?: string } }>;
}): {
  compiledNodes: CompiledGraphNode[];
  compiledEdges: CompiledGraphEdge[];
} {
  const { menus, audioAssets = [], departments = [] } = params;
  const compiledNodes: CompiledGraphNode[] = [];
  const compiledEdges: CompiledGraphEdge[] = [];

  const endKey = "flow_end";
  const firstAudioId = Number((audioAssets[0] as any)?.id || 1);
  const validAudioIds = new Set(audioAssets.map((a) => String(a.id)));

  const pickValidAudioId = (rawId: any) => {
    const cleaned = String(rawId || "").replace(/\D/g, "");
    if (cleaned && validAudioIds.has(cleaned)) return Number(cleaned);
    if (cleaned && validAudioIds.size === 0) return Number(cleaned);
    return firstAudioId;
  };

  const hasConfiguredMessage = (msgType?: string, text?: string, audioId?: string) => {
    if (msgType === "Audio File") {
      return Boolean(String(audioId || "").replace(/\D/g, "") || audioAssets.length > 0);
    }
    return Boolean(String(text || "").trim());
  };

  const addNodeOnce = (node: CompiledGraphNode) => {
    if (!compiledNodes.some((n) => n.node_key === node.node_key)) {
      compiledNodes.push(node);
    }
  };

  const addEdgeOnce = (edge: CompiledGraphEdge) => {
    const dup = compiledEdges.some(
      (e) =>
        e.source_key === edge.source_key &&
        e.condition_type === edge.condition_type &&
        String(e.condition_value || "") === String(edge.condition_value || "")
    );
    if (!dup) {
      compiledEdges.push(edge);
    }
  };

  const addMessageNode = (
    nodeKey: string,
    name: string,
    msgType: string | undefined,
    text: string | undefined,
    lang: string | undefined,
    audioId: string | undefined,
    isStart = false,
    provider?: string,
    voice?: string
  ) => {
    if (msgType === "Audio File") {
      addNodeOnce({
        node_key: nodeKey,
        node_type: "play_audio",
        name,
        is_start: isStart,
        configText: JSON.stringify({ audio_asset_id: pickValidAudioId(audioId) }, null, 2),
      });
    } else {
      const ttsConfig = normalizeTtsConfig({
        text: text || "",
        language: lang,
        provider,
        voice,
      });
      addNodeOnce({
        node_key: nodeKey,
        node_type: "say_text",
        name,
        is_start: isStart,
        configText: JSON.stringify(ttsConfig, null, 2),
      });
    }
  };

  const usedSlugs = new Set<string>();
  const menuSlugMap = new Map<string, string>();
  menus.forEach((m, idx) => {
    let baseSlug = m.isStartMenu
      ? "main_menu"
      : String(m.id || `menu_${idx + 1}`)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_")
          .replace(/^_+|_+$/g, "") || `menu_${idx + 1}`;
    if (usedSlugs.has(baseSlug)) {
      baseSlug = `${baseSlug}_${idx + 1}`;
    }
    usedSlugs.add(baseSlug);
    menuSlugMap.set(m.id, baseSlug);
  });

  const matchDepartment = (nextStep: string, rawDeptId?: string | number) => {
    return (
      departments.find((d) => {
        const code = d.metadata?.queue_number || String(d.id);
        return (
          String(nextStep || "") === `Transfer to ${d.name} (${code})` ||
          String(nextStep || "").includes(d.name) ||
          String(d.id) === String(rawDeptId || "")
        );
      }) || departments[0]
    );
  };

  const resolveTargetKey = (
    nextStep: string | undefined,
    currentMsgKey: string,
    fallbackTransferKeyPrefix: string
  ): string => {
    const step = String(nextStep || "").trim();
    const lower = step.toLowerCase();
    if (!step || lower === "end flow" || lower === "hangup" || lower.includes("end flow")) {
      return endKey;
    }
    if (lower === "repeat current menu" || lower === "repeat menu") {
      return currentMsgKey;
    }
    if (step.startsWith("Jump to:")) {
      const targetName = step.replace(/^Jump to:\s*/i, "").trim().toLowerCase();
      const targetMenu = menus.find(
        (candidate) =>
          candidate.name.trim().toLowerCase() === targetName ||
          candidate.id.trim().toLowerCase() === targetName
      );
      if (targetMenu) {
        return `menu_${menuSlugMap.get(targetMenu.id) || "main_menu"}_message`;
      }
      return currentMsgKey;
    }
    if (lower.startsWith("transfer to ")) {
      const matchedDept = matchDepartment(step);
      const deptId = Number(matchedDept?.id || 1);
      const tKey = `${fallbackTransferKeyPrefix}_transfer_department`;
      addNodeOnce({
        node_key: tKey,
        node_type: "transfer_call",
        name: matchedDept ? `Transfer to ${matchedDept.name}` : `Transfer to Department ${deptId}`,
        is_start: false,
        configText: JSON.stringify({ department_id: deptId, target_type: "department" }, null, 2),
      });
      addEdgeOnce({
        source_key: tKey,
        target_key: endKey,
        condition_type: "transfer_connected",
        condition_value: "",
        priority: 1,
      });
      addEdgeOnce({
        source_key: tKey,
        target_key: endKey,
        condition_type: "transfer_failed",
        condition_value: "",
        priority: 2,
      });
      addEdgeOnce({
        source_key: tKey,
        target_key: endKey,
        condition_type: "transfer_timeout",
        condition_value: "",
        priority: 3,
      });
      return tKey;
    }
    return endKey;
  };

  const hasExplicitStart = menus.some((menu) => menu.isStartMenu);

  menus.forEach((m, idx) => {
    const slug = menuSlugMap.get(m.id) || (m.isStartMenu ? "main_menu" : `menu_${idx + 1}`);
    const msgKey = `menu_${slug}_message`;
    const gatherKey = `menu_${slug}_gather`;
    const isStart = hasExplicitStart ? Boolean(m.isStartMenu) : idx === 0;
    const actions = Array.isArray(m.dtmfActions) ? m.dtmfActions : [];

    addMessageNode(
      msgKey,
      `${m.name} Message`,
      m.msgType || "Text to Speech",
      m.instructionMsg,
      m.instructionLang,
      m.instructionAudioId || m.audioId,
      isStart,
      m.instructionProvider,
      m.instructionVoice
    );

    if (actions.length === 0) {
      addEdgeOnce({
        source_key: msgKey,
        target_key: endKey,
        condition_type: "always",
        condition_value: "",
        priority: 1,
      });
      return;
    }

    const allowedInputs = actions.map((a) => String(a.key)).filter(Boolean);
    addNodeOnce({
      node_key: gatherKey,
      node_type: "gather_input",
      name: `${m.name} Input`,
      is_start: false,
      configText: JSON.stringify(
        {
          allowed_inputs: allowedInputs,
          max_digits: Math.max(1, Number(m.maxDigits ?? 1)),
          max_invalid_retries: Math.max(0, Number(m.maxInvalidRetries ?? 2)),
          max_timeout_retries: Math.max(0, Number(m.maxTimeoutRetries ?? 1)),
          timeout_seconds: Math.max(1, Number(m.timeoutSeconds ?? 5)),
        },
        null,
        2
      ),
    });

    addEdgeOnce({
      source_key: msgKey,
      target_key: gatherKey,
      condition_type: "always",
      condition_value: "",
      priority: 1,
    });

    const invalidTarget = resolveTargetKey(
      m.afterMaxInvalidAction || "Repeat Current Menu",
      msgKey,
      `menu_${slug}_invalid`
    );
    if (hasConfiguredMessage(m.invalidMsgType || "Text to Speech", m.invalidMsg, m.invalidAudioId)) {
      const invalidRespKey = `menu_${slug}_invalid_response`;
      addMessageNode(
        invalidRespKey,
        `${m.name} Invalid Response`,
        m.invalidMsgType || "Text to Speech",
        m.invalidMsg,
        m.invalidLang || m.instructionLang,
        m.invalidAudioId,
        false,
        m.invalidProvider || m.instructionProvider,
        m.invalidVoice || m.instructionVoice
      );
      addEdgeOnce({
        source_key: gatherKey,
        target_key: invalidRespKey,
        condition_type: "invalid_input",
        condition_value: "",
        priority: 90,
      });
      addEdgeOnce({
        source_key: invalidRespKey,
        target_key: invalidTarget,
        condition_type: "always",
        condition_value: "",
        priority: 1,
      });
    } else {
      addEdgeOnce({
        source_key: gatherKey,
        target_key: invalidTarget,
        condition_type: "invalid_input",
        condition_value: "",
        priority: 90,
      });
    }

    const timeoutTarget = resolveTargetKey(
      m.timeoutNextStep || "Repeat Current Menu",
      msgKey,
      `menu_${slug}_timeout`
    );
    if (hasConfiguredMessage(m.timeoutMsgType || "Text to Speech", m.timeoutMsg, m.timeoutAudioId)) {
      const timeoutRespKey = `menu_${slug}_timeout_response`;
      addMessageNode(
        timeoutRespKey,
        `${m.name} Timeout Response`,
        m.timeoutMsgType || "Text to Speech",
        m.timeoutMsg,
        m.instructionLang,
        m.timeoutAudioId,
        false,
        m.instructionProvider,
        m.instructionVoice
      );
      addEdgeOnce({
        source_key: gatherKey,
        target_key: timeoutRespKey,
        condition_type: "timeout",
        condition_value: "",
        priority: 91,
      });
      addEdgeOnce({
        source_key: timeoutRespKey,
        target_key: timeoutTarget,
        condition_type: "always",
        condition_value: "",
        priority: 1,
      });
    } else {
      addEdgeOnce({
        source_key: gatherKey,
        target_key: timeoutTarget,
        condition_type: "timeout",
        condition_value: "",
        priority: 91,
      });
    }

    const compileTransferFallbackTarget = (mode: "failed" | "timeout") => {
      const isTimeout = mode === "timeout";
      const msgType = isTimeout
        ? m.transferTimeoutMsgType || "Text to Speech"
        : m.transferFailedMsgType || "Text to Speech";
      const msgText = isTimeout ? m.transferTimeoutMsg : m.transferFailedMsg;
      const audioId = isTimeout ? m.transferTimeoutAudioId : m.transferFailedAudioId;
      const nextStep = isTimeout
        ? m.transferTimeoutNextStep || "Repeat Current Menu"
        : m.transferFailedNextStep || "Repeat Current Menu";
      const target = resolveTargetKey(nextStep, msgKey, `menu_${slug}_transfer_${mode}`);

      if (hasConfiguredMessage(msgType, msgText, audioId)) {
        const respKey = isTimeout ? "global_transfer_timeout_response" : "global_transfer_failed_response";
        addMessageNode(
          respKey,
          isTimeout ? "Global Transfer Timeout Response" : "Global Transfer Failed Response",
          msgType,
          msgText,
          m.instructionLang,
          audioId,
          false,
          m.instructionProvider,
          m.instructionVoice
        );
        addEdgeOnce({
          source_key: respKey,
          target_key: target,
          condition_type: "always",
          condition_value: "",
          priority: 1,
        });
        return respKey;
      }
      return target;
    };

    actions.forEach((act, actIdx) => {
      const keyStr = String(act.key);
      const actionLower = String(act.businessAction || "").toLowerCase();
      const isTransfer = actionLower.includes("transfer");
      const isConfirm = actionLower.includes("confirm");
      const isCancel = actionLower.includes("cancel");
      const chainNodes: string[] = [];

      if (isConfirm || isCancel) {
        const val = isConfirm ? "confirmed" : "cancelled";
        const varKey = `menu_${slug}_dtmf_${keyStr}_set_order_action`;
        addNodeOnce({
          node_key: varKey,
          node_type: "set_variable",
          name: `Set Order Action ${isConfirm ? "Confirmed" : "Cancelled"}`,
          is_start: false,
          configText: JSON.stringify(
            {
              key: "order_action",
              value: val,
              variables: { order_action: val },
            },
            null,
            2
          ),
        });
        chainNodes.push(varKey);
      }

      if (hasConfiguredMessage(act.messageType || "Text to Speech", act.message, act.audioId)) {
        const respKey = `menu_${slug}_dtmf_${keyStr}_response`;
        addMessageNode(
          respKey,
          `${m.name} DTMF ${keyStr} Response`,
          act.messageType || "Text to Speech",
          act.message,
          act.language || m.instructionLang,
          act.audioId || m.instructionAudioId || m.audioId,
          false,
          act.provider || m.instructionProvider,
          act.voice || m.instructionVoice
        );
        chainNodes.push(respKey);
      }

      if (isTransfer) {
        const matchedDept = matchDepartment(act.nextStep, act.departmentId || act.targetDepartmentId);
        const deptId = Number(matchedDept?.id || 1);
        const transferKey = `menu_${slug}_dtmf_${keyStr}_transfer_department`;
        addNodeOnce({
          node_key: transferKey,
          node_type: "transfer_call",
          name: matchedDept ? `Transfer to ${matchedDept.name}` : `Transfer to Department ${deptId}`,
          is_start: false,
          configText: JSON.stringify({ department_id: deptId, target_type: "department" }, null, 2),
        });
        chainNodes.push(transferKey);
      }

      const nextTarget = isTransfer
        ? String(act.nextStep || "").startsWith("Jump to:")
          ? resolveTargetKey(act.nextStep, msgKey, `menu_${slug}_dtmf_${keyStr}`)
          : endKey
        : actionLower.includes("repeat")
          ? msgKey
          : actionLower.includes("end")
            ? endKey
            : resolveTargetKey(act.nextStep || "End Flow", msgKey, `menu_${slug}_dtmf_${keyStr}`);

      const entryKey = chainNodes.length > 0 ? chainNodes[0] : nextTarget;
      addEdgeOnce({
        source_key: gatherKey,
        target_key: entryKey,
        condition_type: "dtmf",
        condition_value: keyStr,
        priority: actIdx + 1,
      });

      for (let i = 0; i < chainNodes.length - 1; i++) {
        addEdgeOnce({
          source_key: chainNodes[i],
          target_key: chainNodes[i + 1],
          condition_type: "always",
          condition_value: "",
          priority: 1,
        });
      }

      if (isTransfer) {
        const transferKey = chainNodes[chainNodes.length - 1];
        const failedTarget = compileTransferFallbackTarget("failed");
        const timeoutTarget = compileTransferFallbackTarget("timeout");
        addEdgeOnce({
          source_key: transferKey,
          target_key: nextTarget,
          condition_type: "transfer_connected",
          condition_value: "",
          priority: 1,
        });
        addEdgeOnce({
          source_key: transferKey,
          target_key: failedTarget,
          condition_type: "transfer_failed",
          condition_value: "",
          priority: 2,
        });
        addEdgeOnce({
          source_key: transferKey,
          target_key: timeoutTarget,
          condition_type: "transfer_timeout",
          condition_value: "",
          priority: 3,
        });
        return;
      }

      if (chainNodes.length > 0) {
        addEdgeOnce({
          source_key: chainNodes[chainNodes.length - 1],
          target_key: nextTarget,
          condition_type: "always",
          condition_value: "",
          priority: 1,
        });
      }
    });
  });

  addNodeOnce({
    node_key: endKey,
    node_type: "hangup",
    name: "End Flow",
    is_start: false,
    configText: JSON.stringify({ reason: "flow_completed" }, null, 2),
  });

  return { compiledNodes, compiledEdges };
}

export function validateCompiledGraph(
  nodes: CompiledGraphNode[],
  edges: CompiledGraphEdge[]
): string[] {
  const errors: string[] = [];
  const nodeMap = new Map(nodes.map((n) => [n.node_key, n]));

  if (nodes.length === 0) {
    errors.push("Compiled graph has no nodes.");
    return errors;
  }
  if (!nodes.some((n) => n.is_start)) {
    errors.push("Compiled graph has no start node.");
  }

  for (const n of nodes) {
    if (n.node_type === "say_text") {
      try {
        const cfg = JSON.parse(n.configText || "{}");
        if (!String(cfg.text || "").trim()) errors.push(`TTS node "${n.node_key}" is missing text.`);
        if (!String(cfg.provider || "").trim()) errors.push(`TTS node "${n.node_key}" is missing provider.`);
        if (!String(cfg.language || "").trim()) errors.push(`TTS node "${n.node_key}" is missing language.`);
        if (!String(cfg.voice || "").trim()) errors.push(`TTS node "${n.node_key}" is missing voice.`);
      } catch {
        errors.push(`Invalid JSON config on TTS node "${n.node_key}".`);
      }
    }
    if (n.node_type === "gather_input") {
      if (!edges.some((e) => e.source_key === n.node_key && e.condition_type === "timeout")) {
        errors.push(`Gather node "${n.node_key}" is missing a timeout edge.`);
      }
      if (!edges.some((e) => e.source_key === n.node_key && e.condition_type === "invalid_input")) {
        errors.push(`Gather node "${n.node_key}" is missing an invalid_input edge.`);
      }
    }
    if (n.node_type === "transfer_call") {
      if (!edges.some((e) => e.source_key === n.node_key && e.condition_type === "transfer_connected")) {
        errors.push(`Transfer node "${n.node_key}" is missing a transfer_connected edge.`);
      }
      if (!edges.some((e) => e.source_key === n.node_key && e.condition_type === "transfer_failed")) {
        errors.push(`Transfer node "${n.node_key}" is missing a transfer_failed edge.`);
      }
      if (!edges.some((e) => e.source_key === n.node_key && e.condition_type === "transfer_timeout")) {
        errors.push(`Transfer node "${n.node_key}" is missing a transfer_timeout edge.`);
      }
    }
  }

  const edgeKeys = new Set<string>();
  for (const e of edges) {
    if (!nodeMap.has(e.source_key)) {
      errors.push(`Edge source "${e.source_key}" does not exist.`);
    }
    if (!nodeMap.has(e.target_key)) {
      errors.push(`Edge target "${e.target_key}" does not exist.`);
    }
    const condKey = `${e.source_key}::${e.condition_type}::${e.condition_value || ""}`;
    if (edgeKeys.has(condKey)) {
      errors.push(`Duplicate edge condition "${condKey}".`);
    }
    edgeKeys.add(condKey);
  }

  // Detect automatic-only ("always") infinite loops
  const autoAdj = new Map<string, string[]>();
  for (const e of edges) {
    if (e.condition_type === "always") {
      const list = autoAdj.get(e.source_key) || [];
      list.push(e.target_key);
      autoAdj.set(e.source_key, list);
    }
  }
  const visited = new Set<string>();
  const stack = new Set<string>();
  const hasAutoCycle = (key: string): boolean => {
    if (stack.has(key)) return true;
    if (visited.has(key)) return false;
    visited.add(key);
    stack.add(key);
    for (const next of autoAdj.get(key) || []) {
      if (hasAutoCycle(next)) return true;
    }
    stack.delete(key);
    return false;
  };
  for (const n of nodes) {
    if (hasAutoCycle(n.node_key)) {
      errors.push(`Infinite automatic loop detected involving "${n.node_key}".`);
      break;
    }
  }

  // Validate terminal path (every reachable node from start must have a path to flow_end / hangup)
  const startNode = nodes.find((n) => n.is_start);
  if (startNode) {
    const adj = new Map<string, string[]>();
    const revAdj = new Map<string, string[]>();
    for (const e of edges) {
      const fwd = adj.get(e.source_key) || [];
      fwd.push(e.target_key);
      adj.set(e.source_key, fwd);

      const rev = revAdj.get(e.target_key) || [];
      rev.push(e.source_key);
      revAdj.set(e.target_key, rev);
    }

    const reachable = new Set<string>();
    const q: string[] = [startNode.node_key];
    while (q.length > 0) {
      const cur = q.shift()!;
      if (reachable.has(cur)) continue;
      reachable.add(cur);
      for (const nxt of adj.get(cur) || []) {
        if (!reachable.has(nxt)) q.push(nxt);
      }
    }

    const endKeys = nodes.filter((n) => n.node_type === "hangup" || n.node_key === "flow_end").map((n) => n.node_key);
    const canReachEnd = new Set<string>();
    const rq: string[] = [...endKeys];
    while (rq.length > 0) {
      const cur = rq.shift()!;
      if (canReachEnd.has(cur)) continue;
      canReachEnd.add(cur);
      for (const prev of revAdj.get(cur) || []) {
        if (!canReachEnd.has(prev)) rq.push(prev);
      }
    }

    if (!endKeys.some((k) => reachable.has(k))) {
      errors.push("The flow does not contain a reachable end path.");
    } else {
      for (const k of reachable) {
        if (!canReachEnd.has(k)) {
          errors.push(`Reachable node "${k}" has no path to the end node.`);
          break;
        }
      }
    }
  }

  return errors;
}

export function decompileGraphToMenus(params: {
  nodes: CompiledGraphNode[];
  edges: CompiledGraphEdge[];
  departments?: Array<{ id: string | number; name: string; metadata?: { queue_number?: string } }>;
}): CompilerMenuNode[] {
  const { nodes, edges, departments = [] } = params;
  if (!Array.isArray(nodes) || nodes.length === 0) return [];

  const nodeMap = new Map<string, CompiledGraphNode>();
  const parsedConfigMap = new Map<string, Record<string, any>>();
  for (const n of nodes) {
    nodeMap.set(n.node_key, n);
    try {
      parsedConfigMap.set(n.node_key, n.configText?.trim() ? JSON.parse(n.configText) : {});
    } catch {
      parsedConfigMap.set(n.node_key, {});
    }
  }

  const edgesBySource = new Map<string, CompiledGraphEdge[]>();
  for (const e of edges) {
    const list = edgesBySource.get(e.source_key) || [];
    list.push(e);
    edgesBySource.set(e.source_key, list);
  }
  for (const [k, list] of edgesBySource.entries()) {
    list.sort((a, b) => Number(a.priority || 1) - Number(b.priority || 1));
    edgesBySource.set(k, list);
  }

  const menuIds: string[] = [];
  for (const n of nodes) {
    const m = n.node_key.match(/^menu_(.+)_message$/);
    if (m && !menuIds.includes(m[1])) {
      menuIds.push(m[1]);
    }
  }
  if (menuIds.length === 0) return [];

  let startMenuId = menuIds.includes("main_menu") ? "main_menu" : menuIds[0];
  for (const n of nodes) {
    const m = n.node_key.match(/^menu_(.+)_message$/);
    if (n.is_start && m) {
      startMenuId = m[1];
      break;
    }
  }

  const humanizeSlug = (slug: string) =>
    slug
      .split("_")
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

  const menuNameMap = new Map<string, string>();
  for (const mid of menuIds) {
    const msgNode = nodeMap.get(`menu_${mid}_message`);
    const rawName = String(msgNode?.name || "").replace(/\s+Message$/i, "").trim();
    menuNameMap.set(mid, rawName || humanizeSlug(mid));
  }

  const extractMsgFromNode = (node?: CompiledGraphNode) => {
    if (!node) {
      return {
        msgType: "Text to Speech",
        message: "",
        audioId: "",
        language: "English",
        voice: "Standard voice",
        provider: "Google TTS",
      };
    }
    const cfg = parsedConfigMap.get(node.node_key) || {};
    if (node.node_type === "play_audio") {
      return {
        msgType: "Audio File",
        message: "",
        audioId: cfg.audio_asset_id != null ? String(cfg.audio_asset_id) : "",
        language: "English",
        voice: "Standard voice",
        provider: "Google TTS",
      };
    }
    const lang = String(cfg.language || "en").toLowerCase() === "bn" ? "Bangla" : "English";
    return {
      msgType: "Text to Speech",
      message: String(cfg.text || ""),
      audioId: "",
      language: lang,
      voice: String(cfg.voice || "Standard voice"),
      provider: String(cfg.provider || "Google TTS"),
    };
  };

  const resolveStepString = (targetKey: string | undefined, currentMenuId: string): string => {
    if (!targetKey || targetKey === "flow_end") return "End Flow";
    if (targetKey === `menu_${currentMenuId}_message`) return "Repeat Current Menu";
    const menuMatch = targetKey.match(/^menu_(.+)_message$/);
    if (menuMatch) {
      const targetMenuName = menuNameMap.get(menuMatch[1]) || humanizeSlug(menuMatch[1]);
      return `Jump to: ${targetMenuName}`;
    }
    const targetNode = nodeMap.get(targetKey);
    if (targetNode?.node_type === "transfer_call") {
      const cfg = parsedConfigMap.get(targetKey) || {};
      const deptId = Number(cfg.department_id || 0);
      const dept = departments.find((d) => Number(d.id) === deptId);
      if (dept) {
        const code = dept.metadata?.queue_number || String(dept.id);
        return `Transfer to ${dept.name} (${code})`;
      }
      return targetNode.name || `Transfer to Department ${deptId}`;
    }
    return "End Flow";
  };

  const decompileHandler = (
    sourceKey: string,
    condType: CompiledGraphEdge["condition_type"],
    currentMenuId: string,
    defaultMsg: string
  ) => {
    const edge = (edgesBySource.get(sourceKey) || []).find((e) => e.condition_type === condType);
    if (!edge) {
      return {
        msgType: "Text to Speech",
        message: defaultMsg,
        audioId: "",
        nextStep: "Repeat Current Menu",
      };
    }
    const targetNode = nodeMap.get(edge.target_key);
    if (targetNode && (targetNode.node_type === "say_text" || targetNode.node_type === "play_audio") && !edge.target_key.endsWith("_message")) {
      const msg = extractMsgFromNode(targetNode);
      const afterEdge = (edgesBySource.get(edge.target_key) || []).find((e) => e.condition_type === "always");
      return {
        msgType: msg.msgType,
        message: msg.message,
        audioId: msg.audioId,
        nextStep: resolveStepString(afterEdge?.target_key, currentMenuId),
      };
    }
    return {
      msgType: "Text to Speech",
      message: "",
      audioId: "",
      nextStep: resolveStepString(edge.target_key, currentMenuId),
    };
  };

  return menuIds.map((mid) => {
    const msgKey = `menu_${mid}_message`;
    const gatherKey = `menu_${mid}_gather`;
    const msgNode = nodeMap.get(msgKey);
    const gatherNode = nodeMap.get(gatherKey);
    const gatherCfg = parsedConfigMap.get(gatherKey) || {};
    const mainMsg = extractMsgFromNode(msgNode);

    const dtmfEdges = (edgesBySource.get(gatherKey) || []).filter(
      (e) => e.condition_type === "dtmf" && e.condition_value
    );

    let firstTransferNodeKey = "";
    const dtmfActions: CompilerDtmfAction[] = dtmfEdges.map((edge, idx) => {
      const keyStr = String(edge.condition_value);
      let cursor = edge.target_key;
      let businessAction = "End Flow";
      let nextStep = "End Flow";
      let msgInfo = {
        msgType: "Text to Speech",
        message: "",
        audioId: "",
        language: "English",
        voice: "Standard voice",
        provider: "Google TTS",
      };
      let departmentId: number | undefined;

      const visited = new Set<string>();
      while (cursor && !visited.has(cursor)) {
        visited.add(cursor);
        const curNode = nodeMap.get(cursor);
        if (!curNode) {
          nextStep = resolveStepString(cursor, mid);
          break;
        }
        if (curNode.node_type === "set_variable") {
          const cfg = parsedConfigMap.get(cursor) || {};
          const val = String(cfg.value || cfg.variables?.order_action || "").toLowerCase();
          businessAction = val === "cancelled" ? "Cancel order" : "Confirm order";
          const nextEdge = (edgesBySource.get(cursor) || []).find((e) => e.condition_type === "always");
          cursor = nextEdge?.target_key || "";
          continue;
        }
        if ((curNode.node_type === "say_text" || curNode.node_type === "play_audio") && !cursor.endsWith("_message")) {
          msgInfo = extractMsgFromNode(curNode);
          const nextEdge = (edgesBySource.get(cursor) || []).find((e) => e.condition_type === "always");
          cursor = nextEdge?.target_key || "";
          continue;
        }
        if (curNode.node_type === "transfer_call") {
          if (!firstTransferNodeKey) firstTransferNodeKey = cursor;
          businessAction = "Transfer to department";
          const cfg = parsedConfigMap.get(cursor) || {};
          departmentId = Number(cfg.department_id || 1);
          nextStep = resolveStepString(cursor, mid);
          break;
        }
        nextStep = resolveStepString(cursor, mid);
        if (nextStep.startsWith("Jump to:") && businessAction === "End Flow") {
          businessAction = "Jump to Menu";
        } else if (nextStep === "Repeat Current Menu" && businessAction === "End Flow") {
          businessAction = "Repeat menu";
        }
        break;
      }

      return {
        id: `dtmf-${mid}-${keyStr}-${idx}`,
        key: keyStr,
        businessAction,
        nextStep,
        messageType: msgInfo.msgType,
        message: msgInfo.message,
        audioId: msgInfo.audioId || undefined,
        language: msgInfo.language,
        voice: msgInfo.voice,
        provider: msgInfo.provider,
        ...(departmentId ? { departmentId } : {}),
      };
    });

    const invalidInfo = decompileHandler(
      gatherKey,
      "invalid_input",
      mid,
      "Sorry, that option is not available. Please try again."
    );
    const timeoutInfo = decompileHandler(
      gatherKey,
      "timeout",
      mid,
      "We did not receive your input. Please try again."
    );
    const transferFailedInfo = firstTransferNodeKey
      ? decompileHandler(firstTransferNodeKey, "transfer_failed", mid, "Department transfer failed. Returning to menu.")
      : {
          msgType: "Text to Speech",
          message: "Department transfer failed. Returning to menu.",
          audioId: "",
          nextStep: "Repeat Current Menu",
        };
    const transferTimeoutInfo = firstTransferNodeKey
      ? decompileHandler(firstTransferNodeKey, "transfer_timeout", mid, "Customer care agent is busy. Please try again shortly.")
      : {
          msgType: "Text to Speech",
          message: "Customer care agent is busy. Please try again shortly.",
          audioId: "",
          nextStep: "Repeat Current Menu",
        };

    return {
      id: mid,
      name: menuNameMap.get(mid) || humanizeSlug(mid),
      isStartMenu: mid === startMenuId,
      msgType: mainMsg.msgType,
      instructionMsg: mainMsg.message,
      instructionAudioId: mainMsg.audioId || undefined,
      instructionLang: mainMsg.language,
      instructionVoice: mainMsg.voice,
      instructionProvider: mainMsg.provider,
      maxDigits: Math.max(1, Number(gatherCfg.max_digits ?? 1)),
      timeoutSeconds: Math.max(1, Number(gatherCfg.timeout_seconds ?? 5)),
      maxInvalidRetries: Math.max(0, Number(gatherCfg.max_invalid_retries ?? 2)),
      maxTimeoutRetries: Math.max(0, Number(gatherCfg.max_timeout_retries ?? 1)),
      dtmfActions,
      invalidMsgType: invalidInfo.msgType,
      invalidMsg: invalidInfo.message,
      invalidAudioId: invalidInfo.audioId || undefined,
      invalidLang: mainMsg.language,
      invalidVoice: mainMsg.voice,
      invalidProvider: mainMsg.provider,
      afterMaxInvalidAction: invalidInfo.nextStep,
      timeoutMsgType: timeoutInfo.msgType,
      timeoutMsg: timeoutInfo.message,
      timeoutAudioId: timeoutInfo.audioId || undefined,
      timeoutNextStep: timeoutInfo.nextStep,
      transferFailedMsgType: transferFailedInfo.msgType,
      transferFailedMsg: transferFailedInfo.message,
      transferFailedAudioId: transferFailedInfo.audioId || undefined,
      transferFailedNextStep: transferFailedInfo.nextStep,
      transferTimeoutMsgType: transferTimeoutInfo.msgType,
      transferTimeoutMsg: transferTimeoutInfo.message,
      transferTimeoutAudioId: transferTimeoutInfo.audioId || undefined,
      transferTimeoutNextStep: transferTimeoutInfo.nextStep,
    };
  });
}
