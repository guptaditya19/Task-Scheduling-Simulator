#include <nlohmann/json.hpp>
#include <bits/stdc++.h>

using namespace std;
using json = nlohmann::json;

int main() {
    ifstream file("deadlock_input.json");
    json input;
    file >> input;

    vector<int> available = input["available"];
    vector<vector<int>> maxm = input["max"];
    vector<vector<int>> alloc = input["allocation"];

    int n = alloc.size();      // number of processes
    int m = available.size();  // number of resources

    // Calculate Need matrix
    vector<vector<int>> need(n, vector<int>(m));
    for(int i = 0; i < n; i++)
        for(int j = 0; j < m; j++)
            need[i][j] = maxm[i][j] - alloc[i][j];

    vector<bool> finish(n, false);
    vector<int> safeSeq;
    vector<int> work = available;

    int count = 0;

    while(count < n) {
        bool found = false;

        for(int i = 0; i < n; i++) {
            if(!finish[i]) {

                bool possible = true;
                for(int j = 0; j < m; j++) {
                    if(need[i][j] > work[j]) {
                        possible = false;
                        break;
                    }
                }

                if(possible) {
                    for(int j = 0; j < m; j++)
                        work[j] += alloc[i][j];

                    safeSeq.push_back(i);
                    finish[i] = true;
                    found = true;
                    count++;
                }
            }
        }

        if(!found) break; // deadlock
    }

    json output;

    if(count == n) {
        output["safe"] = true;
        output["sequence"] = safeSeq;
    } else {
        output["safe"] = false;
        output["sequence"] = safeSeq;
    }

    cout << output.dump();
}