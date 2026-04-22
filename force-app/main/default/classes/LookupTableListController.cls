public with sharing class LookupTableListController {

    @AuraEnabled(cacheable=true)
    public static List<LookupTableRow> getAllLookupTables() {
        List<LookupTableRow> rows = new List<LookupTableRow>();

        for (DecisionTable dt : [
            SELECT Id, SetupName, DeveloperName, Type, UsageType,
                   DataSourceType, Status, RefreshStatus, LastSyncDate
            FROM DecisionTable
            ORDER BY SetupName
        ]) {
            LookupTableRow row = new LookupTableRow();
            row.id = dt.Id;
            row.name = dt.SetupName;
            row.usageType = formatUsageType(dt.UsageType);
            row.dataSource = formatDataSource(dt.DataSourceType);
            row.status = formatStatus(dt.Status);
            row.lastRefresh = dt.LastSyncDate;
            row.currentActivity = formatRefreshStatus(dt.RefreshStatus);
            row.recordUrl = '/lightning/r/DecisionTable/' + dt.Id + '/view';
            rows.add(row);
        }

        for (DecisionMatrixDefinition dm : [
            SELECT Id, MasterLabel, DeveloperName, LastModifiedDate,
                (SELECT Id, Status, VersionNumber
                 FROM DecisionMatrixDef
                 ORDER BY VersionNumber DESC
                 LIMIT 1)
            FROM DecisionMatrixDefinition
            ORDER BY MasterLabel
        ]) {
            LookupTableRow row = new LookupTableRow();
            row.id = dm.Id;
            row.name = dm.MasterLabel;
            row.usageType = 'Decision Matrix';
            row.dataSource = '';
            row.status = '';
            if (dm.DecisionMatrixDef != null && !dm.DecisionMatrixDef.isEmpty()) {
                row.status = formatStatus(dm.DecisionMatrixDef[0].Status);
            }
            row.lastRefresh = null;
            row.currentActivity = '';
            row.recordUrl = '/lightning/r/DecisionMatrixDefinition/' + dm.Id + '/view';
            rows.add(row);
        }

        return rows;
    }

    private static String formatUsageType(String val) {
        if (val == null) return '';
        if (val == 'Bre') return 'Business Rules';
        return val;
    }

    private static String formatDataSource(String val) {
        if (val == null) return '';
        Map<String, String> labels = new Map<String, String>{
            'SingleSobject' => 'Single Object',
            'MultipleSobjects' => 'Multiple Objects',
            'CsvUpload' => 'CSV Upload',
            'ContextDefinition' => 'Context Definition'
        };
        return labels.containsKey(val) ? labels.get(val) : val;
    }

    private static String formatStatus(String val) {
        if (val == null) return '';
        if (val == 'ActivationInProgress') return 'Activation In Progress';
        return val;
    }

    private static String formatRefreshStatus(String val) {
        if (val == null) return '';
        Map<String, String> labels = new Map<String, String>{
            'Initiated' => 'Queued for Refresh',
            'InProgress' => 'Refreshing',
            'Completed' => 'Refresh Complete',
            'CompletedWithWarnings' => 'Refresh Complete (Warnings)',
            'Failed' => 'Refresh Failed'
        };
        return labels.containsKey(val) ? labels.get(val) : val;
    }

    public class LookupTableRow {
        @AuraEnabled public String id;
        @AuraEnabled public String name;
        @AuraEnabled public String usageType;
        @AuraEnabled public String dataSource;
        @AuraEnabled public String status;
        @AuraEnabled public Datetime lastRefresh;
        @AuraEnabled public String currentActivity;
        @AuraEnabled public String recordUrl;
    }
}
