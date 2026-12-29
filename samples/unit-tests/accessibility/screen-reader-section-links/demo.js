function createInfoRegionLinkChart(extraOptions) {
    return Highcharts.chart('container', Highcharts.merge({
        title: {
            text: 'Screen reader links'
        },
        series: [{
            type: 'line',
            data: [1, 2, 3]
        }]
    }, extraOptions || {}));
}

function getBeforeRegion(chart) {
    return chart.accessibility.components.infoRegions
        .screenReaderSections.before.element;
}

function getAfterRegion(chart) {
    return chart.accessibility.components.infoRegions
        .screenReaderSections.after.element;
}

QUnit.module('Screen reader section links', function () {
    QUnit.test('beforeChartFormat link keeps default tab order', function (
        assert
    ) {
        const chart = createInfoRegionLinkChart({
                accessibility: {
                    screenReaderSection: {
                        beforeChartFormat:
                            '<a id="info-link" href="https://example.com">' +
                            'Details</a>'
                    }
                }
            }),
            region = getBeforeRegion(chart),
            link = region.querySelector('a[href="https://example.com"]');

        assert.ok(link, 'Custom beforeChartFormat link should render');

        if (link) {
            assert.notStrictEqual(
                link.getAttribute('tabindex'),
                '-1',
                'Info region link should not be forced out of tab order'
            );
            assert.strictEqual(
                link.tabIndex,
                0,
                'Info region link should be tabbable by default'
            );
        }
    });

    QUnit.test('custom beforeChartFormatter link keeps default tab order', function (
        assert
    ) {
        const chart = createInfoRegionLinkChart({
                accessibility: {
                    screenReaderSection: {
                        beforeChartFormatter: function () {
                            return '<a href="https://example.com">Details</a>';
                        }
                    }
                }
            }),
            region = getBeforeRegion(chart),
            link = region.querySelector('a[href="https://example.com"]');

        assert.ok(link, 'Custom beforeChartFormatter link should render');

        if (link) {
            assert.strictEqual(
                link.getAttribute('tabindex'),
                null,
                'Info region link should not get an explicit tabindex'
            );
            assert.strictEqual(
                link.tabIndex,
                0,
                'Info region link should remain tabbable'
            );
        }
    });

    QUnit.test('afterChartFormat link keeps default tab order', function (
        assert
    ) {
        const chart = createInfoRegionLinkChart({
                accessibility: {
                    screenReaderSection: {
                        afterChartFormat:
                            '<a href="https://example.com">Details</a>'
                    }
                }
            }),
            region = getAfterRegion(chart),
            link = region.querySelector('a[href="https://example.com"]');

        assert.ok(link, 'Custom afterChartFormat link should render');

        if (link) {
            assert.strictEqual(
                link.tabIndex,
                0,
                'After-chart info region link should remain tabbable'
            );
        }
    });
});
