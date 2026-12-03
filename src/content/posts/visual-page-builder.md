---
title: "可视化页面装修系统：基于 JSON Schema 的拖拽配置"
description: "从零搭建运营自助装修系统：组件协议、JSON Schema 驱动的属性面板、拖拽画布、实时预览与发布回滚的整体实现思路。"
publishDate: 2024-11-09
tags: ["前端", "可视化", "JSON Schema"]
---

## 需求背景

运营活动页变化频繁：换 banner、调顺序、加楼层、改文案。如果每次都要开发介入，排期会排到怀疑人生。

装修系统的目标很明确：**让运营通过拖拽和配置完成页面搭建，研发只负责提供组件**。

## 整体架构

一套最小可用的装修系统包含五部分：

1. **组件库**：每个可装修组件都有唯一的 `type`
2. **物料协议**：描述组件可配置的属性
3. **画布**：拖拽排序、嵌套、选中
4. **属性面板**：根据协议动态生成表单
5. **渲染器**：把最终 JSON 渲染成真实页面

数据流是单向的：

```
组件协议 -> 属性面板
拖拽/配置 -> 页面 JSON -> 画布预览
页面 JSON -> 发布 -> H5 渲染器
```

## 组件协议

每个组件导出一份 schema：

```ts
export const bannerSchema = {
  type: 'banner',
  name: '轮播图',
  props: {
    items: {
      type: 'array',
      label: '图片列表',
      item: {
        image: { type: 'image', label: '图片', required: true },
        link: { type: 'string', label: '跳转链接' },
        title: { type: 'string', label: '标题' },
      },
    },
    autoplay: { type: 'boolean', label: '自动播放', default: true },
    interval: { type: 'number', label: '间隔（ms）', default: 3000, min: 1000 },
  },
};
```

这里没有直接用完整的 JSON Schema 规范，而是定义了一套更贴近表单的轻量协议，内部再转换成 JSON Schema。好处是字段类型、默认值、校验规则都能被属性面板直接消费。

## 属性面板

面板根据 `props` 递归渲染表单控件：

```vue
<template>
  <div v-for="(field, key) in schema.props" :key="key" class="field">
    <label>{{ field.label }}</label>

    <input v-if="field.type === 'string'" v-model="model[key]" />
    <input v-else-if="field.type === 'number'" type="number" v-model.number="model[key]" />
    <switch v-else-if="field.type === 'boolean'" v-model="model[key]" />
    <image-picker v-else-if="field.type === 'image'" v-model="model[key]" />
    <array-editor
      v-else-if="field.type === 'array'"
      :schema="field.item"
      v-model="model[key]"
    />
  </div>
</template>
```

组件只需要描述自己能配什么，不需要关心表单长什么样。新增一个组件，属性面板自动支持。

## 拖拽画布

画布维护一棵节点树，每个节点包含：

```json
{
  "id": "node_1",
  "type": "banner",
  "props": { "autoplay": true, "items": [] },
  "children": []
}
```

拖拽时只操作节点树，用 `id` 做定位和选中。实现上可以用 HTML5 Drag and Drop，也可以用 dnd-kit 这类库。关键是：

- 拖拽过程中只更新预览顺序，松手后再提交到状态
- 支持容器嵌套，但要限制最大层级
- 每次操作都可撤销，用命令模式记录历史

## 预览与发布

画布本身用真实组件渲染，保证「所见即所得」。发布时把节点树序列化成 JSON，附带版本号和页面 ID：

```json
{
  "pageId": "activity_2024_11",
  "version": "v12",
  "nodes": [],
  "updatedAt": "2024-11-09T10:00:00Z"
}
```

C 端 H5 渲染器读取 JSON，按 `type` 映射到组件并渲染。渲染器要兼容旧版本节点，避免新老数据结构不兼容。

## 版本、灰度与回滚

- 每次发布生成不可变版本，保留历史
- 支持按用户、地区或流量比例灰度
- 出问题时一键回滚到上一个版本
- 提供预览链接，运营可以在真机上验收

## 落地建议

- 先做 5～8 个高频组件，跑通链路再扩展
- 组件协议要稳定，改字段要考虑存量数据
- 装修 JSON 要做服务端校验，防止脏数据导致白屏
- 给每个组件加错误边界，单个组件异常不影响整页

## 小结

装修系统的核心不是拖拽，而是「协议」：组件如何描述自己、页面如何描述结构、渲染器如何消费。协议设计好了，画布和面板都只是实现细节。
