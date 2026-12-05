@sidebar
Feature: The sidebar
  The sidebar of a dashboard slides out of the way with its toggle (AdminLTE 4, and 3.2 on a narrow screen) or down to
  its strip of icons (3.2 on a wide screen), and back. A narrow window starts with it collapsed.

  Background:
    Given I am on "/index.html"

  @critical
  Scenario: The toggle collapses and expands the sidebar
    Then the sidebar should be expanded
    When I collapse the sidebar
    Then the sidebar should be collapsed
    When I expand the sidebar
    Then the sidebar should be expanded

  Scenario: On a narrow screen the sidebar starts collapsed and opens over the page
    When I set the viewport to the "xs" breakpoint
    And I go to "/index.html"
    Then the sidebar should be collapsed
    When I expand the sidebar
    Then the sidebar should be expanded
    When we collapse the sidebar
    Then the sidebar should be collapsed
