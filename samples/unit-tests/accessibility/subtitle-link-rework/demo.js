function createReworkSubtitleChart(subtitleText, extraOptions) {
    return Highcharts.chart('container', Highcharts.merge({
        title: {
            text: 'Link test'
        },
        subtitle: {
            text: subtitleText
        },
        series: [{
            type: 'line',
            data: [1, 2, 3]
        }]
    }, extraOptions || {}));
}

function getReworkInfoRegions(chart) {
    return chart.accessibility.components.infoRegions;
}

function getReworkScreenReaderSection(chart) {
    return getReworkInfoRegions(chart)
        .screenReaderSections.before.element;
}

function getReworkSubtitleLink(chart) {
    return chart.subtitle.element.querySelector(
        'a[href="https://example.com"]'
    );
}

function tabBackwardFrom(target) {
    target.dispatchEvent(new KeyboardEvent('keydown', {
        keyCode: 9,
        which: 9,
        shiftKey: true,
        bubbles: true,
        cancelable: true
    }));
}

QUnit.module('Subtitle links rework', function () {
    QUnit.test('Non-string subtitle text is coerced to a string', function (
        assert
    ) {
        const chart = createReworkSubtitleChart(456);

        assert.strictEqual(
            chart.subtitle.element.textContent,
            '456',
            'Subtitle should still render'
        );
        assert.strictEqual(
            getReworkInfoRegions(chart).getSubtitleText(),
            '456',
            'Subtitle text should be coerced to a string'
        );
    });

    QUnit.test('Subtitle text strips unsafe HTML and closes open links', function (
        assert
    ) {
        window.__subtitleReworkOnError = false;

        const chart = createReworkSubtitleChart(
                'Source: <a href="https://example.com">Example</a>' +
                '<img src=x onerror="window.__subtitleReworkOnError=true">'
            ),
            infoRegions = getReworkInfoRegions(chart),
            subtitleHTML = infoRegions.getSubtitleText();

        assert.strictEqual(
            subtitleHTML,
            'Source: <a href="https://example.com">Example</a>',
            'Only safe anchor markup should be kept'
        );
        assert.strictEqual(
            subtitleHTML.indexOf('img'),
            -1,
            'Disallowed tags should not be kept'
        );
        assert.strictEqual(
            subtitleHTML.indexOf('onerror'),
            -1,
            'Inline handlers should not be kept'
        );
        assert.notOk(
            window.__subtitleReworkOnError,
            'Inline handler should not run'
        );

        const unclosedChart = createReworkSubtitleChart(
                'Source: <a href="https://example.com">Example',
                {
                    accessibility: {
                        screenReaderSection: {
                            beforeChartFormatter: function (
                                chart,
                                component
                            ) {
                                return component.getSubtitleText() +
                                    '<div id="after-subtitle">After</div>';
                            }
                        }
                    }
                }
            ),
            unclosedRegion = getReworkScreenReaderSection(unclosedChart),
            unclosedLink = unclosedRegion.querySelector(
                'a[href="https://example.com"]'
            ),
            afterSubtitle = unclosedRegion.querySelector(
                '#after-subtitle'
            );

        assert.strictEqual(
            unclosedLink && unclosedLink.textContent,
            'Example',
            'Unclosed link should only contain its own text'
        );
        assert.ok(
            afterSubtitle &&
            afterSubtitle.previousElementSibling === unclosedLink,
            'Unclosed link should not swallow following region content'
        );
    });

    QUnit.test('Visible subtitle link is not duplicated for screen readers', function (
        assert
    ) {
        const chart = createReworkSubtitleChart(
                'Source: <a href="https://example.com">Example</a>'
            ),
            screenReaderSection = getReworkScreenReaderSection(chart),
            subtitleLink = getReworkSubtitleLink(chart);

        assert.ok(subtitleLink, 'Subtitle should render the link element');
        assert.strictEqual(
            screenReaderSection.querySelectorAll('a[href]').length,
            0,
            'Screen reader region should not duplicate the subtitle link'
        );
        assert.strictEqual(
            chart.renderTo.querySelectorAll('a[href]').length,
            1,
            'Chart should only contain one subtitle link'
        );

        let node = subtitleLink;
        while (node) {
            assert.notStrictEqual(
                node.getAttribute && node.getAttribute('aria-hidden'),
                'true',
                'Ancestor ' + node.nodeName + ' should not be aria-hidden'
            );
            node = node.parentElement;
        }
    });

    QUnit.test('Reverse keyboard navigation reaches subtitle links', function (
        assert
    ) {
        const afterButton = document.createElement('button');

        afterButton.id = 'after-chart';
        afterButton.textContent = 'After chart';
        document.body.appendChild(afterButton);

        const chart = createReworkSubtitleChart(
                'Source: <a href="https://example.com">Example</a>'
            ),
            nav = chart.accessibility.keyboardNavigation,
            link = getReworkSubtitleLink(chart),
            exitAnchor = nav.exitAnchor;

        assert.ok(link, 'Subtitle should render the link element');
        assert.ok(exitAnchor, 'Chart should have an exit anchor');

        // Coming back into the chart from after the exit anchor.
        afterButton.focus();
        exitAnchor.dispatchEvent(new FocusEvent('focus', {
            relatedTarget: afterButton
        }));
        assert.strictEqual(
            document.activeElement,
            link,
            'Shift+Tab back through exit anchor should focus subtitle link'
        );

        // Shift+Tab on the exit anchor itself.
        exitAnchor.focus();
        tabBackwardFrom(exitAnchor);
        assert.strictEqual(
            document.activeElement,
            link,
            'Shift+Tab on exit anchor should focus subtitle link'
        );

        // Move backwards from the position after the subtitle links.
        nav.currentModuleIx = nav.modules.length + 1;
        assert.ok(
            nav.move(-1),
            'Backward navigation should find the subtitle link'
        );
        assert.strictEqual(
            document.activeElement,
            link,
            'move(-1) after modules should focus subtitle link'
        );

        afterButton.remove();
    });
});
