function createSubtitleChart(subtitleText) {
    return Highcharts.chart('container', {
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
    });
}

function getSubtitleLink(chart) {
    return chart.subtitle.element.querySelector(
        'a[href="https://example.com"]'
    );
}

function getScreenReaderSection(chart) {
    return chart.accessibility.components.infoRegions
        .screenReaderSections.before.element;
}

function tabForward(chart) {
    const event = new KeyboardEvent('keydown', { keyCode: 9 });
    chart.accessibility.keyboardNavigation.onKeydown(event);
}

QUnit.module('Subtitle links', function () {
    QUnit.test('Subtitle link is exposed to assistive technology', function (
        assert
    ) {
        const chart = createSubtitleChart(
                'Source: <a href="https://example.com">Example</a>'
            ),
            link = getSubtitleLink(chart);

        assert.ok(link, 'Subtitle should render the link element');

        let node = link;
        while (node) {
            assert.notStrictEqual(
                node.getAttribute && node.getAttribute('aria-hidden'),
                'true',
                'Ancestor ' + node.nodeName + ' should not be aria-hidden'
            );
            node = node.parentElement;
        }
    });

    QUnit.test('Subtitle link can be reached with keyboard Tab', function (
        assert
    ) {
        const chart = createSubtitleChart(
                'Source: <a href="https://example.com">Example</a>'
            ),
            link = getSubtitleLink(chart),
            nav = chart.accessibility.keyboardNavigation;
        let steps = 0;

        assert.ok(link, 'Subtitle should render the link element');

        nav.tabindexContainer.focus();
        while (
            document.activeElement !== link &&
            steps < 20
        ) {
            tabForward(chart);
            ++steps;
        }

        assert.strictEqual(
            document.activeElement,
            link,
            'Tab should move focus to the subtitle link'
        );
        assert.notStrictEqual(
            link.getAttribute('tabindex'),
            '-1',
            'Subtitle link should not have tabindex -1'
        );
        assert.notStrictEqual(
            getComputedStyle(link).pointerEvents,
            'none',
            'Subtitle link should accept pointer events'
        );
        assert.notStrictEqual(
            getComputedStyle(link).display,
            'none',
            'Subtitle link should be displayed'
        );
    });

    QUnit.test('Screen reader region includes the subtitle link', function (
        assert
    ) {
        const chart = createSubtitleChart(
                'Source: <a href="https://example.com">Example</a>'
            ),
            region = getScreenReaderSection(chart),
            regionLink = region.querySelector(
                'a[href="https://example.com"]'
            );

        assert.ok(regionLink, 'Screen reader region should include the link');
        if (!regionLink) {
            return;
        }
        assert.strictEqual(
            regionLink.textContent,
            'Example',
            'Screen reader link should contain the subtitle link text'
        );
        assert.strictEqual(
            regionLink.getAttribute('tabindex'),
            '-1',
            'Hidden screen reader link should not be a tab stop'
        );
    });

    QUnit.test('Plain subtitle keeps keyboard navigation unchanged', function (
        assert
    ) {
        const chart = createSubtitleChart('Plain subtitle'),
            nav = chart.accessibility.keyboardNavigation,
            focusedTags = [];
        let steps = 0,
            reachedExitAnchor = false;

        assert.strictEqual(
            chart.subtitle.element.querySelectorAll('a, [tabindex]').length,
            0,
            'Plain subtitle should not add focusable elements'
        );

        nav.tabindexContainer.focus();
        while (steps < 10) {
            focusedTags.push(document.activeElement &&
                document.activeElement.nodeName);
            if (document.activeElement === nav.exitAnchor) {
                reachedExitAnchor = true;
                break;
            }
            tabForward(chart);
            ++steps;
        }

        assert.ok(reachedExitAnchor, 'Tab should still reach the exit anchor');
        assert.strictEqual(
            focusedTags.indexOf('A'),
            -1,
            'No link should be focused for plain subtitle'
        );
    });
});
