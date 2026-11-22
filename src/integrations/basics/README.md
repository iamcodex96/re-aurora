# @re-code/basics integration

Aurora consumes `@re-code/basics` for generic reusable operations instead of maintaining duplicate implementations.

The first production use is `isPlainObject`, used at the icon-registration and Lucide-loading boundaries to reject arrays, class instances, dates, and other objects with custom prototypes.

Keep imports from the external package inside this integration layer. Component and foundation code should import through the local bridge so the dependency remains explicit, testable, and replaceable.
