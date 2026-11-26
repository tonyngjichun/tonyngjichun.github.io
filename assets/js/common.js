$(document).ready(function() {
  function toggleDrawer(trigger, selector) {
    $(trigger).closest('.bib-entry, li').find(selector).toggleClass('open');
  }

  $('a.abstract').on('click keydown', function(e) {
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    if (e.type === 'keydown') e.preventDefault();
    toggleDrawer(this, '.abstract.hidden');
  });

  $('a.bibtex').on('click keydown', function(e) {
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    if (e.type === 'keydown') e.preventDefault();
    toggleDrawer(this, '.bibtex.hidden');
  });

  $('.copy-bib-btn').on('click', function() {
    var btn = $(this);
    var codeText = btn.closest('.bibtex').find('pre').text().trim();
    if (!codeText) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(codeText).then(function() {
        btn.text('Copied!');
        setTimeout(function() { btn.text('Copy'); }, 1500);
      });
    }
  });

  $('.pub-filter-btn').on('click', function() {
    var filter = $(this).data('filter');
    $('.pub-filter-btn').removeClass('active');
    $(this).addClass('active');

    $('.pub-year-group').each(function() {
      var group = $(this);
      var visibleCount = 0;
      group.find('ol.bibliography > li').each(function() {
        var li = $(this);
        var topic = li.find('.bib-entry').data('topic');
        var matches = (filter === 'all') || (topic === filter);
        li.toggle(matches);
        if (matches) visibleCount += 1;
      });
      group.toggle(visibleCount > 0);
    });
  });

  $('.navbar-nav').find('a').removeClass('waves-effect waves-light');
});
