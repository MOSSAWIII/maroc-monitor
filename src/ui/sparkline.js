export function renderSparklineSvg(containerEl, values, dates, unit = '°C', color = '#2DD4BF') {
  if (!containerEl || !values?.length || typeof d3 === 'undefined') return;
  const w = 290;
  const h = 72;
  const pad = { t: 10, r: 8, b: 18, l: 28 };

  const svg = d3.select(containerEl)
    .append('svg')
    .attr('class', 'spark-svg')
    .attr('viewBox', `0 0 ${w} ${h}`);

  const x = d3.scaleLinear().domain([0, values.length - 1]).range([pad.l, w - pad.r]);
  const minV = d3.min(values);
  const maxV = d3.max(values);
  const y = d3.scaleLinear().domain([minV - 1, maxV + 1]).range([h - pad.b, pad.t]);

  const area = d3.area()
    .x((_, i) => x(i))
    .y0(h - pad.b)
    .y1((d) => y(d))
    .curve(d3.curveMonotoneX);

  const line = d3.line()
    .x((_, i) => x(i))
    .y((d) => y(d))
    .curve(d3.curveMonotoneX);

  svg.append('path').datum(values).attr('fill', color).attr('fill-opacity', 0.14).attr('d', area);
  svg.append('path').datum(values).attr('fill', 'none').attr('stroke', color).attr('stroke-width', 2).attr('d', line);

  svg.selectAll('circle')
    .data(values)
    .enter()
    .append('circle')
    .attr('cx', (_, i) => x(i))
    .attr('cy', (d) => y(d))
    .attr('r', 2.6)
    .attr('fill', color);

  svg.append('text').attr('x', 2).attr('y', pad.t + 4).attr('fill', 'var(--ink-3)').attr('font-size', 9).attr('font-family', 'var(--mono)').text(`${Math.round(maxV)}${unit}`);
  svg.append('text').attr('x', 2).attr('y', h - pad.b).attr('fill', 'var(--ink-3)').attr('font-size', 9).attr('font-family', 'var(--mono)').text(`${Math.round(minV)}${unit}`);

  if (dates?.length) {
    svg.append('text').attr('x', pad.l).attr('y', h - 3).attr('fill', 'var(--ink-3)').attr('font-size', 9).attr('font-family', 'var(--mono)').text(dates[0].slice(5));
    svg.append('text').attr('x', w - pad.r).attr('y', h - 3).attr('text-anchor', 'end').attr('fill', 'var(--ink-3)').attr('font-size', 9).attr('font-family', 'var(--mono)').text(dates[dates.length - 1].slice(5));
  }
}
