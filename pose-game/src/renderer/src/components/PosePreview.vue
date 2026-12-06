<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { drawFigure, type Pose } from '../game/skeleton'

const props = withDefaults(
  defineProps<{ pose: Pose; color?: string; width?: number; height?: number }>(),
  { color: '#6b6b6b', width: 170, height: 150 }
)

const el = ref<HTMLCanvasElement | null>(null)

function draw(): void {
  const c = el.value!.getContext('2d')!
  c.clearRect(0, 0, props.width, props.height)
  const s = props.height / 400
  c.save()
  c.scale(s, s)
  drawFigure(c, props.pose, props.width / 2 / s, 190, props.color, 8)
  c.restore()
}

onMounted(draw)
watch(() => props.pose, draw)
</script>

<template>
  <canvas ref="el" :width="width" :height="height" />
</template>
