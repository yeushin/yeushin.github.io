---
title: "前端组件化：把页面拆成可复用的积木"
description: "从 iOS 组件化迁移到前端：组件粒度怎么定、props 与事件怎么设计、如何用 composable 抽离逻辑，以及组件库落地的一些经验。"
publishDate: 2023-01-28
tags: ["前端", "组件化", "Vue"]
---

## 和 iOS 组件化的相似之处

做了几年 iOS 组件化之后再看前端，会发现很多思路是相通的：都是先划分边界，再定义通信方式，最后沉淀复用。

区别在于前端的变化更快：页面结构、交互和样式经常一起改，组件的边界也更容易被运营需求冲垮。

## 组件粒度

我一般分三层：

- **基础组件**：按钮、输入框、弹窗、空状态，只关心外观和通用交互
- **业务组件**：地址选择、支付方式选择、商品卡片，包含业务语义
- **页面**：负责组合业务组件、取数和路由

粒度没有一个绝对正确的答案。判断标准是：**这个组件能不能被独立描述、独立测试、独立替换**。

## 用 props 和事件划清边界

组件内部状态自己管，跨组件的数据通过 props 传入，变化通过事件抛出。避免子组件直接修改父级数据。

```vue
<script setup lang="ts">
interface Props {
  title: string;
  count?: number;
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  count: 0,
  disabled: false,
});

const emit = defineEmits<{
  (e: 'select', id: string): void;
  (e: 'close'): void;
}>();
</script>

<template>
  <div class="card" :class="{ 'is-disabled': disabled }">
    <header @click="emit('select', title)">{{ title }}</header>
    <p>{{ count }} 条内容</p>
    <button :disabled="disabled" @click="emit('close')">关闭</button>
  </div>
</template>
```

把「能做什么」收敛到事件里，父组件就不需要关心子组件内部的 DOM 结构。

## 逻辑复用：composable / hooks

重复的往往不是模板，而是取数、分页、轮询、权限判断这些逻辑。Vue 3 里用 composable 抽出来：

```ts
export function usePagination<T>(fetcher: (page: number) => Promise<T[]>) {
  const list = ref<T[]>([]);
  const page = ref(1);
  const loading = ref(false);
  const finished = ref(false);

  async function loadMore() {
    if (loading.value || finished.value) return;
    loading.value = true;
    try {
      const data = await fetcher(page.value);
      if (data.length === 0) finished.value = true;
      else {
        list.value.push(...data);
        page.value += 1;
      }
    } finally {
      loading.value = false;
    }
  }

  return { list, page, loading, finished, loadMore };
}
```

React 里则对应自定义 hooks。把副作用和状态封装起来，页面组件就只剩下「怎么展示」。

## 组件库和文档

业务组件一旦超过两三个页面在用，就应该进入组件库：

1. 统一目录、命名和导出方式
2. 用 Storybook 或独立文档页展示所有状态
3. 在 CI 里跑基础的可视化回归或快照测试
4. 明确废弃策略，避免旧组件无限堆积

## 一些容易踩的坑

- **过度抽象**：只出现一次的东西先别抽，等第二次、第三次出现再抽
- **props 爆炸**：参数超过七八个时，考虑拆组件或传一个配置对象
- **样式穿透**：尽量用 CSS 变量和插槽扩展，而不是在父级写 `:deep()`
- **业务耦合**：业务组件不要直接调接口，把数据通过 props 传进来，测试会简单很多

## 小结

组件化的核心不是「拆得越细越好」，而是让每个组件有明确的职责和稳定的接口。先有边界，再谈复用。
